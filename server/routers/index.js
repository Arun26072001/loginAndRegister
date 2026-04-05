const router = require("express").Router();
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const userModel = require("../models/userModel");
const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  host: "smtp.gamil.email",
  port: 587,
  secure: false, // Use true for port 465, false for port 587
  auth: {
    user: process.env.EMAIL_APP_USERNAME,
    pass: process.env.EMAIL_APP_PASSWORD,
  },
});

router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res
        .status(400)
        .send({ message: `${!email ? "Email" : "Password"} is required` });
    }

    const user = await userModel.findOne({ email });
    if (!user) {
      return res.status(404).send({
        message: "You don't have account, please register!",
        status: "failed",
        statusCode: 404,
      });
    }
    const isSamePassword = bcrypt.compareSync(password, user.password);
    if (!isSamePassword) {
      return res.status(400).send({
        message: "Incorrect password",
        status: "failed",
        statuscode: 400,
      });
    }
    user.isLogin = true;
    await user.save();
    const tokenEssentials = {
      isLogin: true,
      name: user.name,
      email: user.email,
    };
    const signKey = process.env.JWT_SIGN_KEY;
    const token = jwt.sign(tokenEssentials, signKey);
    return res.status(200).send({
      message: "Login successfully",
      status: "success",
      nextPath: userObj.isTwoFactAuth ? `/2fa/${userObj.email}` : `/login`,
      token: userObj.isTwoFactAuth ? null : token,
      initalMessage:
        userObj?.country && user.isInitalCome
          ? `Welcome to ${userObj.country}`
          : null,
    });
  } catch (error) {
    console.log("error in login", error);
    return res.status(500).send({ message: error.message });
  }
});

router.post("/register", async (req, res, next) => {
  try {
    const { password } = req.body;
    // password encrypt
    const encryptedPass = bcrypt.hashSync(password, 10);
    const userObj = {
      ...req.body,
      password: encryptedPass,
    };
    await userModel.create({ ...userObj });

    return res.status(201).send({
      messge: "user has been registered successfully",
      status: "success",
      nextPath: userObj.isTwoFactAuth ? `/2fa/${userObj.email}` : `/login`,
    });
  } catch (error) {
    console.log(error.name);
    if (error.name === "ValidationError") {
      const errors = error.errors;
      return res.status(400).send({ message: "Validation Error", errors });
    }
    if (error.code === 11000) {
      return res
        .status(409)
        .send({ message: "user already exists", status: "failed" });
    }
    return res.status(500).send({ message: error.message });
  }
});

router.post("/send-otp", async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await userModel.findOne({ email });
    if (!user) {
      return res
        .status(404)
        .send({ message: "User not found", status: "failed" });
    }
    if (!user.isTwoFactAuth) {
      return res
        .status(400)
        .send({ message: `We can't share otp for in-proper user` });
    }
    const otp = Math.random((1 + Math.random()) * 9999);

    transporter.sendMail({
      from: process.env.EMAIL_APP_USERNAME,
      to: email,
      subject: "OTP verification from Login and Register App",
      text: `Plese enter this OTP: ${otp} to verify the 2FA.`,
    });
    // store the otp and expires in 1m
    const otpToken = jwt.sign({ otp }, process.env.JWT_SIGN_KEY, {
      expiresIn: "1m",
    });
    user.token = otpToken;
    await user.save();
    return res
      .status(200)
      .send({ message: "Otp has been sent to your email, please check it." });
  } catch (error) {
    console.log("error in sendOtp", error);
    return res.status(500).send({ message: error.message });
  }
});

router.post("/verify-otp", async (req, res, next) => {
  try {
    const { email, otp } = req.body;
    const user = await userModel.findOne({ email });
    if (!user) {
      return res
        .status(404)
        .send({ message: "User not found", status: "failed" });
    }

    if (!user.token) {
      return res.status(400).send({
        message: "Invalid user for otp verification",
        status: "failed",
      });
    }

    const tokenDetails = jwt.verify(user.token, process.env.JWT_SIGN_KEY);
    if (otp !== tokenDetails.otp) {
      return res.status(400).send({ message: "Invalid otp" });
    }
    user.isTwoFactAuth = true;
    user.token = null;
    await user.save();

    return res
      .status(200)
      .send({ message: "user has been 2FA completed successfully" });
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(400).send({ message: "OTP has been expired" });
    }
    return res.status(500).send({ message: error.message });
  }
});

router.post("/forget-password", async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await userModel.findOne({ email });
    if (!user) {
      return res
        .status(404)
        .send({ message: "User not found", status: "failed" });
    }

    // send reset-password page for the sepcify email
    const token = jwt.sign({ email }, process.env.JWT_SIGN_KEY);
    const resetPassPath = `/reset-password/${token}`;
    transporter.sendMail({
      from: process.env.EMAIL_APP_USERNAME,
      to: email,
      subject: "Reset password path from LoginAndRegister",
      text: `Please click below link to reset the password,
      
      link: ${resetPassPath}

      `,
    });

    return res.status(200).send({
      message: "Plese verify your gamil, to reset your password",
      status: "success",
    });
  } catch (error) {
    console.log("error in forget-password", error);
    return res.status(500).send({ message: error.message });
  }
});

router.put("/reset-password", async (req, res, next) => {
  try {
    const { token, password, confirmPassword } = req.body;
    if (!token || !password || !confirmPassword) {
      return res.status(400).send({
        message: `${!token ? "Token" : !password ? "Password" : "confirmPassword"} is required`,
      });
    }
    if (password !== confirmPassword) {
      return res.status(400).send({
        message: "password and confirmPassword are must be same",
        status: "failed",
      });
    }

    const { email } = jwt.decode(token);
    const user = await userModel.findOne({ email });
    if (!user) {
      return res
        .status(404)
        .send({ message: "User not found", status: "failed" });
    }
    const hashedPassword = bcrypt.hashSync(password, 10);
    user.password = hashedPassword;
    await user.save();

    return res
      .status(200)
      .send({
        message: "Password has been reset successfully",
        nextPath: "/login",
      });
  } catch (error) {
    console.log("Error in reset-password", error);
    return res.status(500).send({ message: error.message });
  }
});

module.exports = router;
