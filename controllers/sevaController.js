const Seva = require('../models/Seva');

const defaultSevas = [
  {
    name: 'Archana',
    description: 'Personalized prayer performed with sacred chants and offerings.',
    price: 101,
    duration: 20,
    maxBookingsPerSlot: 25,
  },
  {
    name: 'Abhisheka',
    description: 'Ceremonial bathing of the deity with holy substances and mantras.',
    price: 251,
    duration: 30,
    maxBookingsPerSlot: 15,
  },
  {
    name: 'Sahasranama',
    description: 'Recitation of the thousand names of the deity for blessings and peace.',
    price: 151,
    duration: 25,
    maxBookingsPerSlot: 20,
  },
  {
    name: 'Deepa Aradhana',
    description: 'Evening lamp worship with devotional songs and divine illumination.',
    price: 51,
    duration: 15,
    maxBookingsPerSlot: 40,
  },
  {
    name: 'Annadana Seva',
    description: 'Sacred food offering and community meal service to devotees.',
    price: 501,
    duration: 45,
    maxBookingsPerSlot: 10,
  },
  {
    name: 'Ganapathi Homa',
    description: 'Sacred fire ritual dedicated to Lord Ganesha for removing obstacles and bringing prosperity.',
    price: 1001,
    duration: 60,
    maxBookingsPerSlot: 5,
  },
  {
    name: 'Lakshmi Pooja',
    description: 'Special prayers offered to Goddess Lakshmi for wealth, prosperity, and success.',
    price: 501,
    duration: 30,
    maxBookingsPerSlot: 10,
  },
];

const listSevas = async (req, res) => {
  try {
    const sevas = await Seva.find().sort({ createdAt: 1 });
    res.json({ sevas });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch sevas', error: error.message });
  }
};

const addSeva = async (req, res) => {
  try {
    const { name, description, price, duration, maxBookingsPerSlot } = req.body;

    if (!name || !description || price === undefined || duration === undefined || maxBookingsPerSlot === undefined) {
      return res.status(400).json({ message: 'All seva fields are required' });
    }

    const seva = await Seva.create({
      name,
      description,
      price,
      duration,
      maxBookingsPerSlot,
    });

    res.status(201).json({ message: 'Seva created successfully', seva });
  } catch (error) {
    res.status(500).json({ message: 'Failed to create seva', error: error.message });
  }
};

const seedDefaultSevas = async () => {
  await Promise.all(
    defaultSevas.map((seva) =>
      Seva.updateOne(
        { name: seva.name },
        { $setOnInsert: seva },
        { upsert: true }
      )
    )
  );
};

module.exports = {
  defaultSevas,
  listSevas,
  addSeva,
  seedDefaultSevas,
};