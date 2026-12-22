const dataDir=process.argv[2]
const servePort=Number(process.argv[3])
if(!dataDir||!Number.isInteger(servePort)||servePort<1024||servePort>65535)process.exit(2)
homeServer({directory:dataDir,desktop:join(__dirname,'desktop'),port:servePort,hosts:[],code:randomBytes(16).toString('hex')})
 .catch(()=>{process.exitCode=1})
