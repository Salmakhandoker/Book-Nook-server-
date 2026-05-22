const { MongoClient, ServerApiVersion } = require("mongodb");

const uri = process.env.MONGODB_URI;

if (!uri) {
  throw new Error("MONGODB_URI is not defined in environment variables");
}

// Create Mongo Client (singleton)
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

/* =========================
CONNECT DB
========================= */
const connectDB = async () => {
  try {
    // If already connected → skip
    if (client.topology && client.topology.isConnected()) {
      console.log("MongoDB already connected");
      return;
    }

    await client.connect();

    console.log("✅ MongoDB Connected Successfully");

  } catch (error) {
    console.error("❌ MongoDB Connection Error:", error.message);
    process.exit(1);
  }
};

/* =========================
GET DB INSTANCE (SAFE)
========================= */
const getDB = (dbName = "studyNookDB") => {
  if (!client) {
    throw new Error("MongoDB client not initialized");
  }
  return client.db(dbName);
};

module.exports = {
  client,
  connectDB,
  getDB,
};