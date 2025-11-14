const request = require('supertest');
const appUrl = 'http://localhost:4000';
describe('API smoke tests', ()=>{
  test('GET /api/products returns 200', async ()=>{
    const res = await request(appUrl).get('/api/products');
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('items');
  });
});
