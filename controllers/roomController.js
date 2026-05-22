const { ObjectId } = require("mongodb");
const { client } = require("../config/db");

const roomsCollection =
client.db("studyNookDB").collection("rooms");

const bookingsCollection =
client.db("studyNookDB").collection("bookings");

/* =========================
GET ALL ROOMS
========================= */
const getAllRooms = async (req, res) => {
try {

```
const rooms = await roomsCollection
  .find()
  .sort({ createdAt: -1 })
  .toArray();

res.send(rooms);
```

} catch (error) {

```
res.status(500).send({
  success: false,
  message: error.message,
});
```

}
};

/* =========================
GET SINGLE ROOM
========================= */
const getSingleRoom = async (req, res) => {
try {

```
const { id } = req.params;

// CHECK VALID OBJECT ID
if (!ObjectId.isValid(id)) {
  return res.status(400).send({
    success: false,
    message: "Invalid room id",
  });
}

// FIND ROOM
const room = await roomsCollection.findOne({
  _id: new ObjectId(id),
});

// ROOM NOT FOUND
if (!room) {
  return res.status(404).send({
    success: false,
    message: "Room not found",
  });
}

res.send(room);
```

} catch (error) {

```
res.status(500).send({
  success: false,
  message: error.message,
});
```

}
};

/* =========================
ADD ROOM
========================= */
const addRoom = async (req, res) => {
try {

```
const {
  ownerEmail,
  ownerName,
  ownerPhoto,
  roomName,
  image,
  hourlyRate,
  description,
  floor,
  capacity,
  amenities,
} = req.body;

// VALIDATION
if (
  !ownerEmail ||
  !roomName ||
  !image ||
  !hourlyRate
) {
  return res.status(400).send({
    success: false,
    message: "Missing required fields",
  });
}

// ROOM OBJECT
const room = {
  ownerEmail,
  ownerName: ownerName || "",
  ownerPhoto: ownerPhoto || "",

  roomName,
  image,

  hourlyRate: Number(hourlyRate),

  description: description || "",

  floor: floor || "",

  capacity: Number(capacity) || 1,

  amenities: amenities || [],

  bookingCount: 0,

  createdAt: new Date(),
};

// SAVE ROOM
const result =
  await roomsCollection.insertOne(room);

res.send({
  success: true,
  message: "Room added successfully",
  insertedId: result.insertedId,
});
```

} catch (error) {

```
res.status(500).send({
  success: false,
  message: error.message,
});
```

}
};

/* =========================
GET MY ROOMS
========================= */
const getMyRooms = async (req, res) => {
try {

```
const { email } = req.params;

const rooms = await roomsCollection
  .find({
    ownerEmail: email,
  })
  .sort({ createdAt: -1 })
  .toArray();

res.send(rooms);
```

} catch (error) {

```
res.status(500).send({
  success: false,
  message: error.message,
});
```

}
};

/* =========================
UPDATE ROOM
OWNER ONLY
========================= */
const updateRoom = async (req, res) => {
try {

```
const { id } = req.params;

const {
  ownerEmail,
  ...updateData
} = req.body;

// VALID OBJECT ID
if (!ObjectId.isValid(id)) {
  return res.status(400).send({
    success: false,
    message: "Invalid room id",
  });
}

// FIND ROOM
const room = await roomsCollection.findOne({
  _id: new ObjectId(id),
});

// ROOM NOT FOUND
if (!room) {
  return res.status(404).send({
    success: false,
    message: "Room not found",
  });
}

// OWNER CHECK
if (room.ownerEmail !== ownerEmail) {
  return res.status(403).send({
    success: false,
    message:
      "You are not the owner of this room",
  });
}

// UPDATE ROOM
const result =
  await roomsCollection.updateOne(
    {
      _id: new ObjectId(id),
    },
    {
      $set: updateData,
    }
  );

res.send({
  success: true,
  message: "Room updated successfully",
  result,
});
```

} catch (error) {

```
res.status(500).send({
  success: false,
  message: error.message,
});
```

}
};

/* =========================
DELETE ROOM
OWNER ONLY
========================= */
const deleteRoom = async (req, res) => {
try {

```
const { id } = req.params;

const { ownerEmail } = req.body;

// VALID OBJECT ID
if (!ObjectId.isValid(id)) {
  return res.status(400).send({
    success: false,
    message: "Invalid room id",
  });
}

// FIND ROOM
const room = await roomsCollection.findOne({
  _id: new ObjectId(id),
});

// ROOM NOT FOUND
if (!room) {
  return res.status(404).send({
    success: false,
    message: "Room not found",
  });
}

// OWNER CHECK
if (room.ownerEmail !== ownerEmail) {
  return res.status(403).send({
    success: false,
    message:
      "You are not the owner of this room",
  });
}

// DELETE RELATED BOOKINGS
await bookingsCollection.deleteMany({
  roomId: id,
});

// DELETE ROOM
const result =
  await roomsCollection.deleteOne({
    _id: new ObjectId(id),
  });

res.send({
  success: true,
  message: "Room deleted successfully",
  result,
});
```

} catch (error) {

```
res.status(500).send({
  success: false,
  message: error.message,
});
```

}
};

module.exports = {
getAllRooms,
getSingleRoom,
addRoom,
getMyRooms,
updateRoom,
deleteRoom,
};
