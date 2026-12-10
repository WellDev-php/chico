// Deve ser o primeiro import: app.js lê variáveis de ambiente ao ser carregado.
import "dotenv/config";

import app from "./app.js";
import connectDatabase from "./database/db.js";

const port = process.env.PORT || 3000;

await connectDatabase();

app.listen(port, () => {
  console.log(`SERVER RUNNING ON PORT ${port}`);
});
