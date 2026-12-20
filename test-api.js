// Base URL of the local shopping list server
const BASE_URL = "http://localhost:3000";

// Print PASS or FAIL for a test step
function logResult(step, passed) {
  console.log(`${passed ? "PASS" : "FAIL"}: ${step}`);
  if (!passed) {
    process.exitCode = 1;
  }
}

// Run all API checks in order
async function runTests() {
  try {
    // 1. Get the current list of items
    const getRes = await fetch(`${BASE_URL}/api/items`);
    const initialItems = getRes.ok ? await getRes.json() : null;
    logResult("GET /api/items", getRes.ok && Array.isArray(initialItems));

    // 2. Add a test item with POST
    const postRes = await fetch(`${BASE_URL}/api/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Test Item", quantity: 1, price: 10 }),
    });
    const createdItem = postRes.ok ? await postRes.json() : null;
    logResult("POST /api/items", postRes.status === 201 && Boolean(createdItem && createdItem.id));

    // 3. Check that the new test item appears in GET /api/items
    const verifyRes = await fetch(`${BASE_URL}/api/items`);
    const updatedItems = verifyRes.ok ? await verifyRes.json() : [];
    const found = Boolean(createdItem && updatedItems.some((item) => item.id === createdItem.id));
    logResult("Check test item appears", verifyRes.ok && found);

    // 4. Delete the test item
    let deleted = false;
    if (createdItem && createdItem.id) {
      const delRes = await fetch(`${BASE_URL}/api/items/${createdItem.id}`, {
        method: "DELETE",
      });
      deleted = delRes.ok;
    }
    logResult("DELETE /api/items/:id", deleted);

    // 5. Check GET /api/summary returns count, bought, and grandTotal
    const summaryRes = await fetch(`${BASE_URL}/api/summary`);
    const summary = summaryRes.ok ? await summaryRes.json() : null;
    const validSummary =
      Boolean(summary) &&
      typeof summary.count === "number" &&
      typeof summary.bought === "number" &&
      typeof summary.grandTotal === "number";
    logResult("GET /api/summary", summaryRes.ok && validSummary);
  } catch (err) {
    console.log(`FAIL: Could not reach server (${err.message})`);
    process.exitCode = 1;
  }
}

runTests();
