const Comment = require('../models/Comment')
const Post = require('../models/Post')


// Add comment to post
const addComment  = async (req, res) =>{
    try{
        const {content, parentComment} = req.body
        const postId = req.params.id

        //Check if post exists
        const post = await Post.findById(postId)
        if(!post){
            return res.status(400).json({
                success: false,
                message: "Post not found",
            })
        }

        //check if parent comment exists
        if(parentComment){
            const parentCommentExists = await Comment.findById(parentComment)
            if(!parentCommentExists){
                return res.status(404).json({
                    success: false,
                    message: "Parent comment not found",
                })
            }
        }

        //Create comment
        const comment = await Comment.create({
            content,
            author:req.user._id,
            post: postId,
            parentComment: parentComment || null,
        })

        // Populate author details
        await comment.populate("author", "username firstName lastName avatar")

        res.status(201).json({
            success: true,
            message: "Comment added successfully",
            data: {
                    comment,
            },
    })


    }catch(error){
        console.error("Add comment error:", error)
        res.status(500).json({
            success: false,
            message: "Server error adding comment",
        })
    }
}

// Get comments for a post

const getComments = async (req, res) => {
  try {
    const postId = req.params.id
    const page = Number.parseInt(req.query.page) || 1
    const limit = Number.parseInt(req.query.limit) || 10
    const skip = (page - 1) * limit

    // Check if post exists
    const post = await Post.findById(postId)
    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
      })
    }

    // Get top-level comments (not replies)
    const comments = await Comment.find({
      post: postId,
      parentComment: null,
    })
      .populate("author", "username firstName lastName avatar")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean()

    // Get replies for each comment
    const commentsWithReplies = await Promise.all(
      comments.map(async (comment) => {
        const replies = await Comment.find({ parentComment: comment._id })
          .populate("author", "username firstName lastName avatar")
          .sort({ createdAt: 1 })
          .lean()

        return {
          ...comment,
          replies,
          replyCount: replies.length,
        }
      }),
    )

    // Get total comment count
    const totalComments = await Comment.countDocuments({
      post: postId,
      parentComment: null,
    })
    const totalPages = Math.ceil(totalComments / limit)

    res.status(200).json({
      success: true,
      data: {
        comments: commentsWithReplies,
        pagination: {
          currentPage: page,
          totalPages,
          totalComments,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
      },
    })
  } catch (error) {
    console.error("Get comments error:", error)
    res.status(500).json({
      success: false,
      message: "Server error fetching comments",
    })
  }
}

// Update comment
const updateComment = async (req, res) => {
  try {
    const { content } = req.body
    const commentId = req.params.id

    const comment = await Comment.findById(commentId)

    if (!comment) {
      return res.status(404).json({
        success: false,
        message: "Comment not found",
      })
    }

    // Check if user is the author
    if (comment.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to update this comment",
      })
    }

    // Update comment
    comment.content = content
    comment.isEdited = true
    comment.editedAt = new Date()
    await comment.save()

    // Populate author details
    await comment.populate("author", "username firstName lastName avatar")

    res.status(200).json({
      success: true,
      message: "Comment updated successfully",
      data: {
        comment,
      },
    })
  } catch (error) {
    console.error("Update comment error:", error)
    res.status(500).json({
      success: false,
      message: "Server error updating comment",
    })
  }
}


//Delete comment
async (req, res) => {
  try {
    const commentId = req.params.id

    const comment = await Comment.findById(commentId)

    if (!comment) {
      return res.status(404).json({
        success: false,
        message: "Comment not found",
      })
    }

    // Check if user is the author
    if (comment.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to delete this comment",
      })
    }

    // Delete all replies to this comment
    await Comment.deleteMany({ parentComment: commentId })

    // Delete the comment
    await Comment.findByIdAndDelete(commentId)

    res.status(200).json({
      success: true,
      message: "Comment deleted successfully",
    })
  } catch (error) {
    console.error("Delete comment error:", error)
    res.status(500).json({
      success: false,
      message: "Server error deleting comment",
    })
  }
}

//Like/Unlike comment

const toggleCommentLike = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id)

    if (!comment) {
      return res.status(404).json({
        success: false,
        message: "Comment not found",
      })
    }

    const existingLike = comment.likes.find((like) => like.user.toString() === req.user._id.toString())

    if (existingLike) {
      // Unlike the comment
      comment.likes = comment.likes.filter((like) => like.user.toString() !== req.user._id.toString())
    } else {
      // Like the comment
      comment.likes.push({ user: req.user._id })
    }

    await comment.save()

    res.status(200).json({
      success: true,
      message: existingLike ? "Comment unliked" : "Comment liked",
      data: {
        likeCount: comment.likes.length,
        isLiked: !existingLike,
      },
    })
  } catch (error) {
    console.error("Toggle comment like error:", error)
    res.status(500).json({
      success: false,
      message: "Server error toggling comment like",
    })
  }
}

module.exports = {
  addComment,
  getComments,
  updateComment,
  deleteComment,
  toggleCommentLike,
}
