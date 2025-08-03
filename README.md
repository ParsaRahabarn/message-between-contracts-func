# TON Smart Contract Message Patterns

This project is designed to teach different message patterns in TON blockchain.

## 🎯 Educational Goal

This project demonstrates two different approaches for interaction between smart contracts:

### 1️⃣ Two-Step Approach

```typescript
// Step 1: Increase counter
await caller.sendIncreaseAndGet(deployer.getSender(), {
    increaseBy: 5,
    value: toNano('0.05'),
});

// Step 2: Get value
await caller.sendGetCount(deployer.getSender(), {
    value: toNano('0.05'),
});
```

**Advantages:**

- More control over each step
- Better error handling for each step
- More flexibility
- Suitable for complex operations

### 2️⃣ Automatic Callback Approach

```typescript
// Single step: Increase + automatic response
await caller.sendIncreaseWithCallback(deployer.getSender(), {
    increaseBy: 5,
    value: toNano('0.05'),
});
```

**Advantages:**

- Simpler to use
- Fewer transactions
- Suitable for simple operations
- Faster execution

## 🏗️ Project Structure

```
contract-message/
├── contracts/
│   ├── caller.fc              # Main contract (Caller)
│   ├── simple_counter.fc      # Counter contract (SimpleCounter)
│   └── imports/
│       └── stdlib.fc          # Standard library
├── wrappers/
│   ├── Caller.ts              # Caller wrapper
│   └── SimpleCounter.ts       # SimpleCounter wrapper
├── tests/
│   └── SimpleCounter.spec.ts  # Educational tests
└── scripts/
    ├── deploySimpleCounter.ts # Deploy script
    └── incrementSimpleCounter.ts
```

## 🚀 Running the Project

### Install Dependencies

```bash
npm install
```

### Run Tests

```bash
npm run test
```

### Deploy Contracts

```bash
npm run bp
```

## 📚 Key Concepts

### 1. Opcodes

```fc
const op::increase = "op::increase"c;           // 0x7e8764ef
const op::get_count = "op::get_count"c;         // 0xb1a476a3
const op::increase_with_callback = "op::increase_with_callback"c; // 0xc0d8f19b
```

### 2. Message Structure

```fc
var msg = begin_cell()
    .store_uint(0x18, 6)                    // Header
    .store_slice(target_address)            // Address
    .store_coins(0)                         // Coins
    .store_uint(1, 1 + 4 + 4 + 64 + 32 + 1 + 1) // Body header
    .store_ref(body_cell)                   // Body
    .end_cell();
```

### 3. Contract Communication Flow

#### Two-Step Approach:

```
Offchain → Caller → SimpleCounter (increase)
Offchain → Caller → SimpleCounter (get_count) → Caller (response)
```

#### Callback Approach:

```
Offchain → Caller → SimpleCounter (increase_with_callback) → Caller (response)
```

## 🧪 Educational Tests

The project includes three tests:

1. **Two-Step Test**: Demonstrates the two-step approach
2. **Callback Test**: Demonstrates the automatic callback approach
3. **Learning Test**: Compares both approaches

## 💡 Important Notes

- **Gas Management**: Managing gas for multiple transactions
- **Error Handling**: Error handling for each step
- **Message Ordering**: Message processing order
- **State Management**: Contract state management

## 🔧 Further Development

To extend this project, you can:

1. Add new operations
2. Implement more complex patterns
3. Add more tests
4. Optimize contract code

## 📖 Additional Resources

- [TON Documentation](https://ton.org/docs)
- [FunC Language](https://ton.org/docs/develop/func/overview)
- [TON Development](https://ton.org/docs/develop/smart-contracts)
