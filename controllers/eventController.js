const Event = require('../models/Event');

const addEvent = async (req, res) => {
  try {
    const { title, description, date } = req.body;

    if (!title || !description || !date) {
      return res.status(400).json({ message: 'Title, description, and date are required' });
    }

    const event = await Event.create({
      title,
      description,
      date,
    });

    res.status(201).json({ message: 'Event created successfully', event });
  } catch (error) {
    res.status(500).json({ message: 'Failed to create event', error: error.message });
  }
};

const listEvents = async (req, res) => {
  try {
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    const events = await Event.find({ date: { $gte: now } }).sort({ date: 1 });
    res.json({ events });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch events', error: error.message });
  }
};

module.exports = {
  addEvent,
  listEvents,
};