require("dotenv").config();
const express = require("express");
const app = express();
const cookieParser = require('cookie-parser')
const connectDb = require("./config/db");
const cors = require('cors');
const {startReminderJob} = require("./utils/reminderScheduler");


// Core Middleware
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

// API Routes
app.use("/auth", authRoutes);
app.use("/notices", noticeRoutes);
app.use("/personal-docs", personalDocRoutes);
app.use("/calendar", calendarRoutes);




// Start DB, Cron Scheduler, and Server
connectDb()
  .then(() => {
    startReminderJob(); // Start the reminder job after successful database connection
    console.log("DataBase is connected Successfully");
    app.listen(port, (req, res) => console.log("Server is Listening"));
  })
  .catch((err) => {
    console.log("Error: " + err.message);
  });
