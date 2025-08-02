const Post = require("../models/Post")
const Comment = require("../models/Comment")

//Get all posts with pagination

const getAllPosts = async (req, res) => {
  try {
    const page = Number.parseInt(req.query.page) || 1
    const limit = Number.parseInt(req.query.limit) || 10
    const skip = (page - 1) * limit

    // Build query
    const query = { status: "published", isPublished: true }

    // Add category filter if provided
    if (req.query.category && req.query.category !== "all") {
      query.category = req.query.category
    }

    // Add search functionality
    if (req.query.search) {
      query.$or = [
        { title: { $regex: req.query.search, $options: "i" } },
        { content: { $regex: req.query.search, $options: "i" } },
        { tags: { $in: [new RegExp(req.query.search, "i")] } },
      ]
    }

    // Get posts with author details
    const posts = await Post.find(query)
      .populate("author", "username firstName lastName avatar")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean()

    // Get comment counts for each post
    const postsWithCommentCount = await Promise.all(
      posts.map(async (post) => {
        const commentCount = await Comment.countDocuments({ post: post._id })
        return {
          ...post,
          commentCount,
        }
      }),
    )

    // Get total count for pagination
    const totalPosts = await Post.countDocuments(query)
    const totalPages = Math.ceil(totalPosts / limit)

    res.status(200).json({
      success: true,
      data: {
        posts: postsWithCommentCount,
        pagination: {
          currentPage: page,
          totalPages,
          totalPosts,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
      },
    })
  } catch (error) {
    console.error("Get all posts error:", error)
    res.status(500).json({
      success: false,
      message: "Server error fetching posts",
    })
  }
}

//Get single post by ID

const getPostById = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id).populate("author", "username firstName lastName avatar bio").lean()

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
      })
    }

    // Increment views
    await Post.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } })

    // Get comments for this post
    const comments = await Comment.find({ post: req.params.id, parentComment: null })
      .populate("author", "username firstName lastName avatar")
      .sort({ createdAt: -1 })
      .lean()

    // Get comment count
    const commentCount = await Comment.countDocuments({ post: req.params.id })

    res.status(200).json({
      success: true,
      data: {
        post: {
          ...post,
          commentCount,
        },
        comments,
      },
    })
  } catch (error) {
    console.error("Get post by ID error:", error)
    res.status(500).json({
      success: false,
      message: "Server error fetching post",
    })
  }
}

//Create new post

const createPost = async (req, res) => {
  try {
    const { title, content, summary, image, tags, category } = req.body

    const post = await Post.create({
      title,
      content,
      summary,
      image,
      tags: tags || [],
      author: req.user._id,
    })

    // Populate author details
    await post.populate("author", "username firstName lastName avatar")

    res.status(201).json({
      success: true,
      message: "Post created successfully",
      data: {
        post,
      },
    })
  } catch (error) {
    console.error("Create post error:", error)
    res.status(500).json({
      success: false,
      message: "Server error creating post",
    })
  }
}

//Update post
const updatePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id)

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
      })
    }

    // Check if user is the author
    if (post.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to update this post",
      })
    }

    const { title, content, summary, image, tags, category } = req.body

    const updatedPost = await Post.findByIdAndUpdate(
      req.params.id,
      {
        title,
        content,
        summary,
        image,
        tags: tags || [],
        category: category || "Other",
      },
      {
        new: true,
        runValidators: true,
      },
    ).populate("author", "username firstName lastName avatar")

    res.status(200).json({
      success: true,
      message: "Post updated successfully",
      data: {
        post: updatedPost,
      },
    })
  } catch (error) {
    console.error("Update post error:", error)
    res.status(500).json({
      success: false,
      message: "Server error updating post",
    })
  }
}

//Delete post

const deletePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id)

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
      })
    }

    // Check if user is the author
    if (post.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to delete this post",
      })
    }

    // Delete all comments associated with this post
    await Comment.deleteMany({ post: req.params.id })

    // Delete the post
    await Post.findByIdAndDelete(req.params.id)

    res.status(200).json({
      success: true,
      message: "Post deleted successfully",
    })
  } catch (error) {
    console.error("Delete post error:", error)
    res.status(500).json({
      success: false,
      message: "Server error deleting post",
    })
  }
}

// Get user's posts

const getMyPosts = async (req, res) => {
  try {
    const page = Number.parseInt(req.query.page) || 1
    const limit = Number.parseInt(req.query.limit) || 10
    const skip = (page - 1) * limit

    const posts = await Post.find({ author: req.user._id })
      .populate("author", "username firstName lastName avatar")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean()

    // Get comment counts for each post
    const postsWithCommentCount = await Promise.all(
      posts.map(async (post) => {
        const commentCount = await Comment.countDocuments({ post: post._id })
        return {
          ...post,
          commentCount,
        }
      }),
    )

    const totalPosts = await Post.countDocuments({ author: req.user._id })
    const totalPages = Math.ceil(totalPosts / limit)

    res.status(200).json({
      success: true,
      data: {
        posts: postsWithCommentCount,
        pagination: {
          currentPage: page,
          totalPages,
          totalPosts,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
      },
    })
  } catch (error) {
    console.error("Get my posts error:", error)
    res.status(500).json({
      success: false,
      message: "Server error fetching your posts",
    })
  }
}

//Like/Unlike post

const toggleLike = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id)

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
      })
    }

    const existingLike = post.likes.find((like) => like.user.toString() === req.user._id.toString())

    if (existingLike) {
      // Unlike the post
      post.likes = post.likes.filter((like) => like.user.toString() !== req.user._id.toString())
    } else {
      // Like the post
      post.likes.push({ user: req.user._id })
    }

    await post.save()

    res.status(200).json({
      success: true,
      message: existingLike ? "Post unliked" : "Post liked",
      data: {
        likeCount: post.likes.length,
        isLiked: !existingLike,
      },
    })
  } catch (error) {
    console.error("Toggle like error:", error)
    res.status(500).json({
      success: false,
      message: "Server error toggling like",
    })
  }
}

module.exports = {
  getAllPosts,
  getPostById,
  createPost,
  updatePost,
  deletePost,
  getMyPosts,
  toggleLike,
}
