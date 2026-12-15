const nodemailer = require('nodemailer')

// Gmail SMTP Transporter
const transporter = nodemailer.createTransport({
    service : "gmail",
    auth :{
        user : process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    }
})

// Send Email Helper
const sendEmail = async ({to, bcc, subject, html})=>{
    if(!process.env.EMAIL_USER || !process.env.EMAIL_PASS){
        console.warn("EMAIL_USER or EMAIL_PASS not set — skipping email.");
    return false;
    }

    if (!to && (!bcc || bcc.length === 0)){
        return false
    }

    try {
        await transporter.sendMail({
            from: `"InfoPilot" <${process.env.EMAIL_USER}>`,
            to,
            bcc,
            subject,
            html,
        })
        console.log(`Email sent: ${subject}`)
        return true
    } catch (err) {
        console.error("Email Send Error:" , err.message)
        return false
    }
}

module.exports = {sendEmail}