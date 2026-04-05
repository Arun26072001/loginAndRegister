const express = require("express");
const app = express();
require("dotenv").config();
const indexRouter = require("./routers/index.js");
const { dbConnection } = require("./db/dbConnection.js");

// db connection
dbConnection();

app.use("/v2", indexRouter);
app.use("/v2/health", (_, res) => {
  return res.send("<h1>Application is running</h1>");
});
const port = process.env.PORT;

app.listen(port, () => {
  console.log("application is running on 30003 port");
});
