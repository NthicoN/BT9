var express = require("express");
var router = express.Router();
let messageController = require('../controllers/messages');
let messageModel = require('../schemas/messages');
let { checkLogin } = require('../utils/authHandler.js');
const mongoose = require("mongoose");

// GET / - Get last message of each conversation for current user
router.get("/", checkLogin, async function (req, res, next) {
    try {
        let userId = new mongoose.Types.ObjectId(req.userId);
        let lastMessages = await messageController.GetLastMessagesForUser(userId);
        res.send(lastMessages);
    } catch (error) {
        res.status(400).send({ message: error.message });
    }
});

// GET /:userId - Get all messages between current user and specified user
router.get("/:userId", checkLogin, async function (req, res, next) {
    try {
        let currentUserId = new mongoose.Types.ObjectId(req.userId);
        let targetUserId = new mongoose.Types.ObjectId(req.params.userId);
        
        let messages = await messageController.GetMessagesBetweenUsers(currentUserId, targetUserId);
        res.send(messages);
    } catch (error) {
        res.status(400).send({ message: error.message });
    }
});

// POST / - Create a new message
router.post("/", checkLogin, async function (req, res, next) {
    let session = await mongoose.startSession();
    let transaction = session.startTransaction();
    try {
        let { to, messageContent } = req.body;
        
        // Validate required fields
        if (!to) {
            return res.status(400).send({ message: "Recipient ID (to) is required" });
        }
        if (!messageContent || !messageContent.type || !messageContent.text) {
            return res.status(400).send({ 
                message: "Message content must include type ('text' or 'file') and text" 
            });
        }
        
        // Validate message type
        if (!['text', 'file'].includes(messageContent.type)) {
            return res.status(400).send({ 
                message: "Message type must be either 'text' or 'file'" 
            });
        }
        
        let newMessage = await messageController.CreateAMessage(
            req.userId,
            to,
            messageContent,
            session
        );
        
        let result = await newMessage.populate('from', 'username fullName avatarUrl');
        result = await result.populate('to', 'username fullName avatarUrl');
        
        session.commitTransaction();
        session.endSession();
        
        res.send(result);
    } catch (error) {
        session.abortTransaction();
        session.endSession();
        res.status(400).send({ message: error.message });
    }
});

module.exports = router;
