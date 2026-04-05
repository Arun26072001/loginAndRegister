const mongoose = require("mongoose");

exports.dbConnection = () => {
  try {
    mongoose.connect("mongodb://localhost:27017/loginAndRegister");
    console.log("db has been connected");
  } catch (error) {
    console.log("error in connect db", error);
  }
};
