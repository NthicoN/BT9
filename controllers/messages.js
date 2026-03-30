let messageModel = require('../schemas/messages');

module.exports = {
    CreateAMessage: async function (from, to, messageContent, session) {
        let newMessage = new messageModel({
            from: from,
            to: to,
            messageContent: messageContent
        });
        await newMessage.save({ session });
        return newMessage;
    },

    GetMessagesBetweenUsers: async function (userId1, userId2) {
        return await messageModel
            .find({
                $or: [
                    { from: userId1, to: userId2 },
                    { from: userId2, to: userId1 }
                ],
                isDeleted: false
            })
            .populate('from', 'username fullName avatarUrl')
            .populate('to', 'username fullName avatarUrl')
            .sort({ createdAt: -1 });
    },

    GetLastMessagesForUser: async function (userId) {
        // Get the last message from each conversation
        return await messageModel.aggregate([
            {
                $match: {
                    $or: [
                        { from: userId },
                        { to: userId }
                    ],
                    isDeleted: false
                }
            },
            {
                $addFields: {
                    otherUser: {
                        $cond: [
                            { $eq: ['$from', userId] },
                            '$to',
                            '$from'
                        ]
                    }
                }
            },
            {
                $sort: { createdAt: -1 }
            },
            {
                $group: {
                    _id: '$otherUser',
                    lastMessage: {
                        $first: '$$ROOT'
                    }
                }
            },
            {
                $replaceRoot: { newRoot: '$lastMessage' }
            },
            {
                $lookup: {
                    from: 'users',
                    localField: 'from',
                    foreignField: '_id',
                    as: 'fromUser'
                }
            },
            {
                $lookup: {
                    from: 'users',
                    localField: 'to',
                    foreignField: '_id',
                    as: 'toUser'
                }
            },
            {
                $unwind: {
                    path: '$fromUser',
                    preserveNullAndEmptyArrays: true
                }
            },
            {
                $unwind: {
                    path: '$toUser',
                    preserveNullAndEmptyArrays: true
                }
            },
            {
                $sort: { createdAt: -1 }
            }
        ]);
    }
};
