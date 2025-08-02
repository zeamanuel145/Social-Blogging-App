const mongoose = require('mongoose')

const commentSchema = new mongoose.Schema(
    {
        content: {
            type: String,
            required: [true, "Comment content is required"],
            trim: true,
            minlength: [1, "Comment must have at least one character"],
            maxlength: [1000, "Comment cannot exceed 1000 characters"],
        },
        author: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        post: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Post",
            required: true,
        },
        parentComment: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Comment",
            default: null,
        },
        likes: [
            {
                user: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "User",
                },
                    createdAt: {
                    type: Date,
                    default: Date.now,
                },
            },
        ],
        isEdited: {
            type: Boolean,
            default: false,
        },
        editedAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
    },
)

// Indexes for better query performance
commentSchema.index({ post: 1, createdAt: -1 })
commentSchema.index({ author: 1 })
commentSchema.index({ parentComment: 1 })

// Virtual for like count
commentSchema.virtual("likeCount").get(function () {
  return this.likes.length
})

// Ensure virtual fields are serialized
commentSchema.set("toJSON", { virtuals: true })
commentSchema.set("toObject", { virtuals: true })

module.exports = mongoose.model("Comment", commentSchema)