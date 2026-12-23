// Load environment variables (.env.local overrides .env), Express, path, and Supabase client
require("dotenv").config({ path: [".env.local", ".env"] });
const express = require("express");
const path = require("path");
const { createClient } = require("@supabase/supabase-js");
const app = express();

// Set the port number and initialize the Supabase client
const PORT = 3000;
const supabaseKey =
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_PUBLISHABLE_KEY ||
  process.env.SUPABASE_ANON_KEY;
const supabase = createClient(process.env.SUPABASE_URL, supabaseKey);

// Serve static files from the public folder and parse JSON request bodies
app.use(express.static(path.join(__dirname, "public")));
app.use(express.json());

// Fetch all shopping list items from Supabase ordered by id
app.get("/api/items", async (req, res) => {
  const { data, error } = await supabase
    .from("items")
    .select("*")
    .order("id", { ascending: true });

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  res.json(data);
});

// Return the item count, bought count, and grand total from Supabase
app.get("/api/summary", async (req, res) => {
  const { data, error } = await supabase
    .from("items")
    .select("quantity, price, bought");

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  const count = data.length;
  const bought = data.filter((item) => item.bought).length;
  const grandTotal = data.reduce((sum, item) => sum + item.quantity * Number(item.price), 0);

  res.json({ count, bought, grandTotal });
});

// Add a new item to Supabase
app.post("/api/items", async (req, res) => {
  const { name, quantity, price } = req.body || {};
  const cleanName = typeof name === "string" ? name.trim() : "";
  const qty = Number(quantity);
  const itemPrice = Number(price);

  if (!cleanName || !Number.isFinite(qty) || qty < 1 || !Number.isFinite(itemPrice) || itemPrice < 0) {
    return res.status(400).json({ error: "Invalid item data" });
  }

  const { data, error } = await supabase
    .from("items")
    .insert({ name: cleanName, quantity: qty, price: itemPrice, bought: false })
    .select()
    .single();

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  res.status(201).json(data);
});

// Mark an item as bought or not bought in Supabase
app.patch("/api/items/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { data: existing, error: findError } = await supabase
    .from("items")
    .select("bought")
    .eq("id", id)
    .maybeSingle();

  if (findError) {
    return res.status(500).json({ error: findError.message });
  }
  if (!existing) {
    return res.status(404).json({ error: "Item not found" });
  }

  const nextBought = req.body && typeof req.body.bought === "boolean" ? req.body.bought : !existing.bought;
  const { data, error } = await supabase
    .from("items")
    .update({ bought: nextBought })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  res.json(data);
});

// Delete an item by id from Supabase
app.delete("/api/items/:id", async (req, res) => {
  const id = Number(req.params.id);
  const { data, error } = await supabase
    .from("items")
    .delete()
    .eq("id", id)
    .select("id");

  if (error) {
    return res.status(500).json({ error: error.message });
  }
  if (!data || data.length === 0) {
    return res.status(404).json({ error: "Item not found" });
  }

  res.json({ deleted: id });
});

// Start the server locally when run directly, and export app for Vercel
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`http://localhost:${PORT}`);
  });
}

module.exports = app;
