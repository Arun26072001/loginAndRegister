const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, index: true, unique: true },
    password: { type: String, required: true },
    isTwoFactAuth: { type: Boolean, default: false },
    token: { type: String },
    isLogin: { type: Boolean, default: false },
    country: { type: String },
    isInitalCome: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true },
);

module.exports = mongoose.model("users", userSchema);
