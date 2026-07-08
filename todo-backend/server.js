// server.js - Complete Node.js backend with MongoDB
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/todoapp')
  .then(() => console.log('✅ MongoDB connected'))
  .catch(err => console.error('❌ MongoDB connection error:', err));

// Todo Schema
const todoSchema = new mongoose.Schema({
  text: {
    type: String,
    required: true,
    trim: true
  },
  completed: {
    type: Boolean,
    default: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const Todo = mongoose.model('Todo', todoSchema);

// ============ CRUD ROUTES ============

// CREATE - Add new todo (single)
app.post('/api/todos', async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || text.trim() === '') {
      return res.status(400).json({ error: 'Todo text is required' });
    }
    const newTodo = new Todo({ text: text.trim() });
    const savedTodo = await newTodo.save();
    res.status(201).json(savedTodo);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ✅ NEW: BULK CREATE - Add multiple todos at once
app.post('/api/todos/bulk', async (req, res) => {
  try {
    const todos = req.body;
    
    // Validate input
    if (!Array.isArray(todos) || todos.length === 0) {
      return res.status(400).json({ 
        error: 'Please provide an array of todos with "text" field' 
      });
    }

    // Validate each todo has text
    const invalidTodos = todos.filter(todo => !todo.text || todo.text.trim() === '');
    if (invalidTodos.length > 0) {
      return res.status(400).json({ 
        error: 'Each todo must have a "text" field',
        invalid: invalidTodos 
      });
    }

    // Clean data - trim text
    const cleanTodos = todos.map(todo => ({
      text: todo.text.trim(),
      completed: todo.completed || false
    }));

    // Insert all todos
    const insertedTodos = await Todo.insertMany(cleanTodos);
    
    res.status(201).json({
      message: `✅ ${insertedTodos.length} todos added successfully`,
      todos: insertedTodos
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// READ - Get all todos
app.get('/api/todos', async (req, res) => {
  try {
    const todos = await Todo.find().sort({ createdAt: -1 });
    res.json(todos);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// UPDATE - Update todo (text or completed status)
app.put('/api/todos/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { text, completed } = req.body;

    const updateData = {};
    if (text !== undefined) updateData.text = text.trim();
    if (completed !== undefined) updateData.completed = completed;

    const updatedTodo = await Todo.findByIdAndUpdate(
      id,
      updateData,
      { returnDocument: 'after', runValidators: true }
    );

    if (!updatedTodo) {
      return res.status(404).json({ error: 'Todo not found' });
    }
    res.json(updatedTodo);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE - Delete a todo
app.delete('/api/todos/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const deletedTodo = await Todo.findByIdAndDelete(id);
    if (!deletedTodo) {
      return res.status(404).json({ error: 'Todo not found' });
    }
    res.json({ message: 'Todo deleted successfully', id });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});