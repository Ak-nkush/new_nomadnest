require('dotenv').config()

const http = require('http')
const app = require('./src/app')
const connectDB = require('./src/config/db')
const { initSocket } = require('./src/modules/messages/socket.handler')
const { startCronJobs } = require('./src/utils/cronJobs')
const { ensureSingleAdmin } = require('./src/modules/admin/admin.service')

const PORT = process.env.PORT || 5000

connectDB()
  .then(async () => {
    await ensureSingleAdmin()
    const server = http.createServer(app)
    initSocket(server)
    startCronJobs()
    server.listen(PORT, () => {
      console.log(`NomadNest server running on port ${PORT}`)
    })
  })
