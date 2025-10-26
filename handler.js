const { DynamoDBClient, ScanCommand, ReturnValue } = require("@aws-sdk/client-dynamodb");

const {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  UpdateCommand,
  DeleteCommand
} = require("@aws-sdk/lib-dynamodb");

const express = require("express");
const serverless = require("serverless-http");

const app = express();

const USERS_TABLE = process.env.USERS_TABLE;
const client = new DynamoDBClient();
const docClient = DynamoDBDocumentClient.from(client);

app.use(express.json());

// Código de prueba
app.get("/", async (req, res) => {
  res.status(200).json({"Mensaje":"Bienvenidos a mi API"});
});

app.get("/users", async (req, res) => {
  try{
    const command = new ScanCommand ({TableName: USERS_TABLE});
    const { Items } = await docClient.send(command);
    res.status(200).json({Items});
  }catch (error){
    console.log("ERROR: ",error);
    res.status(500).json({ "error:":"Usuarios no encontrados" });
  }
});

  

app.get("/users/:userId", async (req, res) => {
  const params = {
    TableName: USERS_TABLE,
    Key: {
      userId: req.params.userId,
    },
  };

  try {
    const command = new GetCommand(params);
    const { Item } = await docClient.send(command);
    if (Item) {
      const { userId, name } = Item;
      res.json({ userId, name });
    } else {
      res
        .status(404)
        .json({ error: 'Could not find user with provided "userId"' });
    }
  } catch (error) {
    console.log(error);
    res.status(500).json({ error: "Could not retrieve user" });
  }
});

app.post("/users", async (req, res) => {
  const { userId, name } = req.body;
  if (typeof userId !== "string") {
    res.status(400).json({ error: '"userId" must be a string' });
  } else if (typeof name !== "string") {
    res.status(400).json({ error: '"name" must be a string' });
  }

  const params = {
    TableName: USERS_TABLE,
    Item: { userId, name },
  };

  try {
    const command = new PutCommand(params);
    await docClient.send(command);
    res.json({ userId, name });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not create user" });
  }
});

// Código de prueba para el método PUT
app.put("/users/:userId", async (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ "Mensaje": '"name" es requerido' });
  const params = {
    TableName: USERS_TABLE,
    Key: {userId: req.params.userId,},
    UpdateExpression: "set #name = :name",
    ExpressionAttributeNames: {"#name": "name",},
    ExpressionAttributeValues: {":name": name,},
    ReturnValues: "ALL_NEW",
  };
  try {
    const command = new UpdateCommand(params);
    const result = await docClient.send(command);
    res.status(200).json(result.Attributes);
  } catch (error) {
    console.log("Error: " + error);
    res.status(500).json({ error: "No se puede actualizar usuario" });
  }
});

app.delete("/users/:userId", async (req, res) => {
 const params = {
    TableName: USERS_TABLE,
    Key: { userId: req.params.userId },
  };
  try {
    const command = new DeleteCommand(params);
    await docClient.send(command);
    res.status(200).json({ "Mensaje": "Usuario eliminado exitosamente" });
  } catch (error) {
    console.log("Error: " + error);
    res.status(500).json({ error: "No se puede eliminar usuario" });
  }

});

app.use((req, res, next) => {
  return res.status(404).json({
    error: "Not Found",
  });
});

exports.handler = serverless(app);
