const mongoose = require('mongoose')

// Connect to MongoDB
const connectDb = async ()=>{
    await mongoose.connect(process.env.MONGO_URL)
}

module.exports = connectDb