    const mongoose = require('mongoose')
    const {Schema, model} = mongoose

    const userSchema = Schema({
        fullName : {
            type: String,
            required: true
        },

        emailId:{
            type: String,
            required: true,
            unique: true,
            trim: true
        },
        password:{
            type: String,
            required : false
        },

        role:{
            type: String,
            enum : ['student', 'teacher' , 'admin'],
            default: 'student'
        },

        collegeId: {
            type: String,
            required: false
        },

        department: {
            type: String,
            required: false,
        },

        googleId :{
            type: String,
            default: null
        }
        
    },{timestamps : true})

module.exports = model("User", userSchema, "users")