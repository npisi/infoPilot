require("dotenv").config();
const express = require("express");
const app = express();
const cookieParser = require('cookie-parser')
const connectDb = require("./config/db");
const cors = require('cors');


app.use(express.json());
app.use(cookieParser())


const authRoutes = require("./routes/authRoutes");
const noticeRoutes = require('./routes/noticeRoutes')
const personalDocRoutes = require("./routes/personalDocRoutes");
const calendarRoutes = require("./routes/calendarRoutes");

const port = 5000;

app.use(cors({ 
  origin: "http://localhost:5173",
  credentials: true 
}));

app.use("/auth", authRoutes);
app.use("/notices", noticeRoutes);
app.use("/personal-docs", personalDocRoutes);
app.use("/calendar", calendarRoutes);




connectDb()
  .then(() => {
    console.log("DataBase is connected Successfully");
    app.listen(port, (req, res) => console.log("Server is Listening"));
  })
  .catch((err) => {
    console.log("Error: " + err.message);
  });
