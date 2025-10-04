const express = require('express')
const app = express()
const cors = require('cors')
require('dotenv').config()

app.use(cors())
app.use(express.static('public'))
app.use(express.urlencoded({ extended: true }))
app.use(express.json())

app.get('/', (req, res) => {
  res.sendFile(__dirname + '/views/index.html')
});

// In-memory storage
let users = [];
let exercises = [];
let userIdCounter = 1;

// Helper function to generate user ID
const generateUserId = () => {
  return (userIdCounter++).toString(16).padStart(24, '0');
};

// POST /api/users - Create a new user
app.post('/api/users', (req, res) => {
  const username = req.body.username;
  
  if (!username) {
    return res.json({ error: 'Username is required' });
  }
  
  const newUser = {
    username: username,
    _id: generateUserId()
  };
  
  users.push(newUser);
  res.json(newUser);
});

// GET /api/users - Get all users
app.get('/api/users', (req, res) => {
  res.json(users);
});

// POST /api/users/:_id/exercises - Add exercise for a user
app.post('/api/users/:_id/exercises', (req, res) => {
  const userId = req.params._id;
  const { description, duration, date } = req.body;
  
  // Find the user
  const user = users.find(u => u._id === userId);
  
  if (!user) {
    return res.json({ error: 'User not found' });
  }
  
  if (!description || !duration) {
    return res.json({ error: 'Description and duration are required' });
  }
  
  // Validate duration
  const parsedDuration = parseInt(duration);
  if (isNaN(parsedDuration) || parsedDuration <= 0) {
    return res.json({ error: 'Duration must be a positive number' });
  }
  
  // Parse date or use current date
  let exerciseDate;
  if (date) {
    exerciseDate = new Date(date);
    if (isNaN(exerciseDate.getTime())) {
      return res.json({ error: 'Invalid date format' });
    }
  } else {
    exerciseDate = new Date();
  }
  
  // Create exercise object with raw date for filtering
  const exercise = {
    userId: userId,
    description: description,
    duration: parsedDuration,
    date: exerciseDate.toDateString(),
    rawDate: exerciseDate.getTime()
  };
  
  exercises.push(exercise);
  
  // Return response in the required format
  res.json({
    username: user.username,
    description: exercise.description,
    duration: exercise.duration,
    date: exercise.date,
    _id: user._id
  });
});

// GET /api/users/:_id/logs - Get user's exercise log
app.get('/api/users/:_id/logs', (req, res) => {
  const userId = req.params._id;
  const { from, to, limit } = req.query;
  
  // Find the user
  const user = users.find(u => u._id === userId);
  
  if (!user) {
    return res.json({ error: 'User not found' });
  }
  
  // Filter exercises for this user
  let userExercises = exercises.filter(ex => ex.userId === userId);
  
  // Apply date filters if provided using numeric comparison
  if (from) {
    const fromDate = new Date(from).getTime();
    userExercises = userExercises.filter(ex => ex.rawDate >= fromDate);
  }
  
  if (to) {
    const toDate = new Date(to).getTime();
    userExercises = userExercises.filter(ex => ex.rawDate <= toDate);
  }
  
  // Sort by date ascending for deterministic output
  userExercises.sort((a, b) => a.rawDate - b.rawDate);
  
  // Apply limit if provided
  if (limit) {
    userExercises = userExercises.slice(0, parseInt(limit));
  }
  
  // Format the log array
  const log = userExercises.map(ex => ({
    description: ex.description,
    duration: ex.duration,
    date: ex.date
  }));
  
  // Return response in the required format
  res.json({
    username: user.username,
    count: log.length,
    _id: user._id,
    log: log
  });
});


const listener = app.listen(process.env.PORT || 5000, '0.0.0.0', () => {
  console.log('Your app is listening on port ' + listener.address().port)
})
