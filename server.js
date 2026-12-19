const express = require('express');
const mysql = require('mysql2/promise');
const app = express();
app.use(express.json());

const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: 'rootroot',
})

async function createDB() {
    await pool.query(`create database if not exists store`);
    await pool.query(`use store`);
    await pool.query(`
        create table if not exists suppliers (
            supplier_id int auto_increment primary key,
            supplier_name text,
            contact_number text
        )
    `)
    await pool.query(`
        create table if not exists products (
            product_id int auto_increment primary key,
            product_name text,
            price decimal(10, 2),
            stock_quantity int,
            supplier_id int,
            foreign key (supplier_id) references suppliers(supplier_id)
        )
    `)
    await pool.query(`
        create table if not exists sales (
            sale_id int auto_increment primary key,
            product_id int,
            quantity_sold int,
            sale_date date,
            foreign key (product_id) references products(product_id)
        )
    `);
    console.log("database and tables created")
}
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
app.post('/products',async(req,res)=>{
    try {
        const {productName,price,stockQuantity,supplierId}=req.body
        if (!productName||price==null||stockQuantity==null) {
            return res.status(400).json({message:"missing required fields"})
        }
        const [result]=await pool.query('insert into products (product_name,price,stock_quantity,supplier_id) values (?, ?, ?, ?)',
            [productName,price,stockQuantity,supplierId])
        res.status(201).json({message:'product added',id:result.insertId})
    } catch(err){
        res.status(500).json({error:err.message})
    }
})
///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
app.get('/products',async(req,res)=>{
    try{
        const [rows]=await pool.query('select * from products')
        res.status(200).json(rows)
    }catch(err){
        res.status(500).json({error:err.message})
    }
})
//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
app.get('/products/:id',async(req,res)=>{
    try {
        const [rows] = await pool.query('select * from products where product_id = ?',[req.params.id])
        const product = rows[0]
        if (!product){
            return res.status(404).json({message:"not found"})
        }
        res.status(200).json(product)
    }catch(err){
        res.status(500).json({error:err.message})
    }
})
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
app.put('/products/:id',async(req,res)=>{
    try {
        const {productName,price,stockQuantity}=req.body;
        if (!productName||price==null||stockQuantity==null) {
            return res.status(400).json({message:"missing required fields"})
        }
        const [result]=await pool.query('update products set product_name=?,price = ?,stock_quantity=? where product_id=?',
            [productName,price,stockQuantity,req.params.id])
        if(result.affectedRows===0) {
            return res.status(404).json({message:"not found"})
        }
        res.status(200).json({message:"product updated"})
    }catch(err){
        res.status(500).json({error:err.message})
    }
})
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
app.delete('/products/:id',async(req,res)=>{
    try {
        const [result]=await pool.query('delete from products where product_id=?',[req.params.id]);
        if (result.affectedRows===0) {
            return res.status(404).json({message:"Not found"})
        }
        res.status(200).json({message:'product deleted'})
    } catch(err){
        res.status(500).json({error:err.message})
    }
});
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
app.post('/suppliers',async(req,res)=>{
    try {
        const {supplierName,contactNumber}=req.body;
        if (!supplierName){
            return res.status(400).json({message:"missing required fields"})
        }
        const [result]=await pool.query('insert into suppliers(supplier_name,contact_number)values(?, ?)',
            [supplierName,contactNumber])
        res.status(201).json({message:'Supplier added',id:result.insertId})
    }catch(err){
        res.status(500).json({error:err.message})
    }
})
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
app.get('/suppliers',async(req,res)=>{
    try {
        const [rows]=await pool.query('select * from suppliers')
        res.status(200).json(rows)
    } catch(err){
        res.status(500).json({error:err.message})
    }
})
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
app.put('/suppliers/:id',async(req,res)=>{
    try{
        const {supplierName,contactNumber } = req.body
        const [result]=await pool.query('update suppliers set supplier_name=?,contact_number=? where supplier_id=?',
            [supplierName,contactNumber,req.params.id])
        if (result.affectedRows===0) {
            return res.status(404).json({message:"not found"});
        }
        res.status(200).json({message:"supplier updated"});
    }catch(err){
        res.status(500).json({error:err.message});
    }
});
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
app.delete('/suppliers/:id',async(req,res)=>{
    try{
        const [result]=await pool.query('delete from suppliers where supplier_id=?',[req.params.id])
        if (result.affectedRows===0) {
            return res.status(404).json({message:"not found"});
        }
        res.status(200).json({message:"supplier deleted"});
    } catch(err){
        res.status(500).json({error:err.message});
    }
});
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
app.post('/sales',async(req,res)=>{
    try {
        const {productId,quantitySold,saleDate}=req.body;
        if (!productId||quantitySold==null||!saleDate){
            return res.status(400).json({message:"missing required fields"})
        }
        const [product]=await pool.query('select product_id from products where product_id=?',[productId])
        if (product.length === 0) {
            return res.status(404).json({message:"product not found"})
        }
        const [result] = await pool.query('insert into sales (product_id,quantity_sold,sale_date) values(?, ?, ?)',
            [productId,quantitySold,saleDate])
        res.status(201).json({message:'sale recorded',id:result.insertId})
    } catch(err){
        res.status(500).json({error:err.message})
    }
});
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
app.get('/sales',async(req,res)=>{
    try {
        const [rows]=await pool.query('select * from sales')
        res.status(200).json(rows)
    } catch(err){
        res.status(500).json({error:err.message})
    }
});
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
app.get('/sales/product/:productId',async(req,res)=>{
    try {
        const [rows]=await pool.query('select * from sales where product_id=?',[req.params.productId])
        res.status(200).json(rows)
    } catch(err){
        res.status(500).json({error:err.message})
    }
})
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
app.put('/alter-tables',async(req,res)=>{
    try {
        const [cols]=await pool.query("show columns from products like 'category'")
        if (cols.length===0) {
            await pool.query('alter table products add column category varchar(100)')
        }
        await pool.query('alter table suppliers modify column contact_number varchar(15)')
        await pool.query('alter table products modify column product_name varchar(255) not null')
        res.status(200).json({message:"table alterations completed"})
    } catch(err){
        res.status(500).json({error:err.message})
    }
})
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
app.delete('/alter-tables/category',async(req,res)=>{
    try {
        const [cols]=await pool.query("show columns from products like 'category'")
        if (cols.length===0) {
            return res.status(404).json({message:"category column not found"})
        }
        await pool.query('alter table products drop column category')
        res.status(200).json({message:"category column removed"})
    } catch(err){
        res.status(500).json({error:err.message})
    }
})
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
app.post('/seed-data',async(req,res)=>{
    try {
        const [sup]=await pool.query("insert into suppliers (supplier_name,contact_number) values ('FreshFoods','01001234567')")
        const supplierId = sup.insertId
        const [products]=await pool.query(
            `insert into products (product_name,price,stock_quantity,supplier_id) values
            ('Milk', 15.00, 50, ?),
            ('Bread', 10.00, 30, ?),
            ('Eggs', 20.00, 40, ?)`,
            [supplierId,supplierId,supplierId]
        )
        const milkId = products.insertId
        await pool.query("insert into sales(product_id,quantity_sold,sale_date) values (?, 2, '2025-05-20')",[milkId])
        res.status(201).json({message:"seed data inserted"})
    }catch(err){
        res.status(500).json({error:err.message})
    }
})
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
app.put('/update-bread',async(req, res)=>{
    try {
        await pool.query("update products set price=25.00 where product_name='Bread'")
        res.status(200).json({message:"bread price updated"})
    } catch(err){
        res.status(500).json({error:err.message})
    }
});
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
app.delete('/delete-eggs',async(req, res)=>{
    try {
        await pool.query("delete from products where product_name='Eggs'")
        res.status(200).json({message:"eggs deleted"});
    } catch (err) {
        res.status(500).json({error:err.message})
    }
})
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
app.get('/reports/total-sold',async(req,res)=>{
    try {
        const [rows]=await pool.query(`select products.product_id,products.product_name,sum(sales.quantity_sold) as total_sold
            from products left join sales on products.product_id=sales.product_id
            group by products.product_id,products.product_name`)
        res.status(200).json(rows)
    } catch (err) {
        res.status(500).json({error:err.message})
    }
});
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
app.get('/reports/highest-stock',async(req,res)=>{
    try {
        const [rows]=await pool.query('select * from products order by stock_quantity desc limit 1')
        const product=rows[0]
        if (!product) {
            return res.status(404).json({message:"Not found"})
        }
        res.status(200).json(product)
    }catch(err){
        res.status(500).json({error:err.message})
    }
});
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
app.get('/reports/suppliers-f',async(req,res)=>{
    try{
        const [rows]=await pool.query("select * from suppliers where supplier_name like 'F%'")
        res.status(200).json(rows)
    }catch(err){
        res.status(500).json({error:err.message})
    }
});
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
app.get('/reports/never-sold',async(req,res)=>{
    try {
        const [rows]=await pool.query(`select products.* from products left join sales on products.product_id=sales.product_id
            where sales.sale_id is null`)
        res.status(200).json(rows)
    }catch(err){
        res.status(500).json({error:err.message})
    }
});
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
app.get('/reports/sales-details',async(req,res)=>{
    try{
        const [rows]=await pool.query(`select products.product_name,sales.quantity_sold,sales.sale_date from sales
            join products on sales.product_id=products.product_id`)
        res.status(200).json(rows)
    } catch(err){
        res.status(500).json({error:err.message})
    }
});
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
app.use((req,res)=>{
    res.status(404).json({message:'route not found'})
});

createDB().then(()=>{
    app.listen(3000,()=>{
        console.log('Server running on port 3000')
    });
});