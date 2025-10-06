import e from "express";
import axios from "axios";
import PG from "pg";
const app = e();
const port = 3000;

app.use(e.static('public'));
app.use(e.json());
app.use(e.urlencoded({ options: true }));

// Database init;
const db = new PG.Client({
	user : "postgres",
	password : "master",
	port : "5432",
	database : "postgres",
	host : "localhost"
});

db.connect();

let books = [];

const COVER_URL = "https://covers.openlibrary.org/b/id/";
const SEARCH_URL = "https://openlibrary.org/search.json?q=";

async function searchBook(book_name) {

	try {
		const sanitizeName = book_name.replaceAll(" ", "+");
		const result = await axios.get(SEARCH_URL + sanitizeName + "&page=1");
		const title = result.data.docs[0].title;
		const coverImg = result.data.docs[0].cover_i;
		const author = result.data.docs[0].author_name;
		const dataFinal = {
			title : title,
			cover_url : COVER_URL + coverImg + "-M.jpg",
			author : author[0]
		}
		return dataFinal;
	} catch(err) {
		console.error(err);
	}
}

async function loadData() {
	try {
		const result = await db.query("SELECT * FROM books");
		books = result.rows;
		console.log(result.rows);
		return result.rows;
	} catch(err) {
		console.error(err);
	}
}

const updateData = async (id , data) => {
	try {
		const detailBook = await searchBook(data);
		const result = await db.query("UPDATE books SET book_title = $2, cover_url = $3, author = $4 WHERE id = $1", [id, detailBook.title, detailBook.cover_url, detailBook.author]);
		return result.rows[0];
	} catch(err) {
		console.error(err);
	}
}

const deleteData = async (id) => {
  try {
    const result = await db.query("DELETE FROM books WHERE id = $1", [id]);
    console.log(result.rows[0]);
    return result.rows[0];
  } catch(err) {
    console.error(err);
  }
}

app.get('/', async (req, res) => {
	await loadData();
	res.render('index.ejs', {
		books : books
	});
});
app.get('/add', (req, res) => {
	res.render("add.ejs");
})

app.post('/create', async (req, res) => {
	try {
		const data = await searchBook(req.body.book_title);
		console.log(data);
		const result = await db.query("INSERT INTO books(book_title, cover_url, author) VALUES($1,$2,$3)", [data.title, data.cover_url, data.author]);
		res.redirect("/");
	} catch (err) {
		res.status(400, {
			error: err
		});
	}
});

app.post("/edit" , async (req,res) => {
	try {
		console.log(req.body.id, req.body.book_title);
		await updateData(req.body.id, req.body.book_title);
		res.redirect("/");
	} catch(err) {

	}
});

app.post("/delete", async (req, res) => {
  await deleteData(req.body.id);
  res.redirect('/');
});

app.listen(port, () => {
	console.log(`App is running, now listening to port : ${port}`);
})