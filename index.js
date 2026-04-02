const { Command } = require("commander");
const { XMLBuilder } = require("fast-xml-parser");
const fs = require("fs");
const fsPromises = require("fs/promises");
const http = require("http");
const url = require("url");

const program = new Command();

program.configureOutput({
  outputError: (str, write) => {
    if (str.includes("required option") || str.includes("argument missing")) {
      write("Please, specify all required parameters (-i, -h, -p)\n");
    } else {
      write(str);
    }
  }
});

program
  .requiredOption("-i, --input <path>", "шлях до вхідного файлу")
  .requiredOption("-h, --host <host>", "адреса сервера")
  .requiredOption("-p, --port <port>", "порт сервера");

program.parse(process.argv);
const options = program.opts();

if (!fs.existsSync(options.input)) {
  console.error("Cannot find input file");
  process.exit(1);
}

async function readJSON(filePath) {
  const data = await fsPromises.readFile(filePath, "utf8");
  return data.split("\n").filter(line => line.trim()).map(line => JSON.parse(line));
}

function filterCars(cars, query) {
  let filtered = cars;

  if (query.max_mpg) {
    const threshold = parseFloat(query.max_mpg);
    filtered = filtered.filter(car => car.mpg < threshold);
  }

  filtered = filtered.map(car => {
    const resultCar = {
      model: car.model,
      mpg: car.mpg
    };
    if (query.cylinders === "true") {
      resultCar.cyl = car.cyl;
    }
    return resultCar;
  });

  return filtered;
}

const server = http.createServer(async (req, res) => {
  if (req.url === '/favicon.ico') {
    res.writeHead(204);
    res.end();
    return;
  }
  
  try {
    const query = url.parse(req.url, true).query;

    let cars = await readJSON(options.input);

    cars = filterCars(cars, query);

    const builder = new XMLBuilder({ ignoreAttributes: false, format: true });
    const xmlData = builder.build({ cars: { car: cars } });

    await fsPromises.writeFile("output.xml", xmlData, "utf8");

    res.writeHead(200, { "Content-Type": "application/xml" });
    res.end(xmlData);
  } catch (err) {
    console.error(err);
    res.writeHead(500, { "Content-Type": "text/plain" });
    res.end("Error reading or processing file\n");
  }
});

server.listen(parseInt(options.port), options.host, () => {
  console.log(`Server running at http://${options.host}:${options.port}/`);
});