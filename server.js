const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/trading', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

// Trade Schema
const Trade = mongoose.model('Trade', new mongoose.Schema({
  symbol: String,
  entry: Number,
  exit: Number,
  stopLoss: Number,
  takeProfit: Number,
  result: { type: String, enum: ['win', 'loss', 'breakeven'] },
  date: Date,
  notes: String,
}));

// POST /trades - Add a trade
app.post('/trades', async (req, res) => {
  const trade = new Trade(req.body);
  await trade.save();
  res.status(201).send(trade);
});

// GET /trades - Get all trades
app.get('/trades', async (req, res) => {
  const trades = await Trade.find();
  res.send(trades);
});

// DELETE /trades/:id - Delete a trade
app.delete('/trades/:id', async (req, res) => {
  await Trade.findByIdAndDelete(req.params.id);
  res.send({ success: true });
});

// GET /metrics - Calculate performance
app.get('/metrics', async (req, res) => {
  const trades = await Trade.find();
  const total = trades.length;
  const wins = trades.filter(t => t.result === 'win').length;
  const losses = trades.filter(t => t.result === 'loss').length;
  const breakevens = trades.filter(t => t.result === 'breakeven').length;

  const winRate = total ? (wins / total) * 100 : 0;
  const expectancy = total
    ? trades.reduce((acc, t) => {
        const risk = Math.abs(t.entry - t.stopLoss);
        const reward = Math.abs(t.exit - t.entry);
        const rMultiple = reward / risk;
        return acc + (t.result === 'win' ? rMultiple : t.result === 'loss' ? -1 : 0);
      }, 0) / total
    : 0;

  res.send({ total, wins, losses, breakevens, winRate, expectancy });
});

// Start server
app.listen(3000, () => {
  console.log('Server running on http://localhost:3000');
});
