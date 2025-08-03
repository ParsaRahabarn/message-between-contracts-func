import { Blockchain, SandboxContract, TreasuryContract } from '@ton/sandbox';
import { Cell, toNano } from '@ton/core';
import { Caller } from '../wrappers/Caller';
import { SimpleCounter } from '../wrappers/SimpleCounter';
import '@ton/test-utils';
import { compile } from '@ton/blueprint';

describe('Caller', () => {
    let code: Cell;
    let simpleCounterCode: Cell;
    let blockchain: Blockchain;
    let simpleCounter: SandboxContract<SimpleCounter>;
    let caller: SandboxContract<Caller>;
    let deployer: SandboxContract<TreasuryContract>;

    beforeAll(async () => {
        code = await compile('Caller');
        simpleCounterCode = await compile('SimpleCounter');
    });

    beforeEach(async () => {
        blockchain = await Blockchain.create();
        deployer = await blockchain.treasury('deployer');

        simpleCounter = blockchain.openContract(
            SimpleCounter.createFromConfig({
                id: 1,
                counter: 0,
            }, simpleCounterCode)
        );

        // Deploy SimpleCounter first
        await simpleCounter.sendDeploy(deployer.getSender(), toNano('0.05'));

        caller = blockchain.openContract(
            Caller.createFromConfig({
                id: 1,
                counterValue: 0,
                simpleCounterAddress: simpleCounter.address,
            }, code)
        );

        const deployResult = await caller.sendDeploy(deployer.getSender(), toNano('0.05'));
        expect(deployResult.transactions).toHaveTransaction({
            from: deployer.address,
            to: caller.address,
            success: true,
        });
    });

    it('should increase counter and get value back', async () => {
        const increaseBy = 5;
        
        // Send increase message through Caller (now automatically sends get_count too)
        const increaseResult = await caller.sendIncreaseAndGet(deployer.getSender(), {
            increaseBy: increaseBy,
            value: toNano('0.3'), // More TON for two messages with gas separation
        });

        // Verify increase transaction
        expect(increaseResult.transactions).toHaveTransaction({
            from: caller.address,
            to: simpleCounter.address,
            success: true
        });

        // Wait for message processing (both increase and get_count)
        await new Promise(resolve => setTimeout(resolve, 100));
        
        // Check the stored counter value in the caller contract (should be updated automatically)
        const counterValue = await caller.getStoredCounter();
        expect(counterValue).toBe(increaseBy);
        console.log("counterValue : ", counterValue);
        
        // Verify SimpleCounter state directly
        const simpleCounterValue = await simpleCounter.getCounter();
        expect(simpleCounterValue).toBe(increaseBy);
    });

    it('should increase counter with automatic callback', async () => {
        const increaseBy = 3;
        
        // Send increase_with_callback message through Caller
        const result = await caller.sendIncreaseWithCallback(deployer.getSender(), {
            increaseBy: increaseBy,
            value: toNano('0.05'),
        });

        // Verify increase_with_callback transaction
        expect(result.transactions).toHaveTransaction({
            from: caller.address,
            to: simpleCounter.address,
            success: true
        });

        // Wait for message processing and callback
        await new Promise(resolve => setTimeout(resolve, 100));
        
        // Check the stored counter value in the caller contract (should be updated automatically)
        const counterValue = await caller.getStoredCounter();
        expect(counterValue).toBe(increaseBy);
        console.log("callback counterValue : ", counterValue);
        
        // Verify SimpleCounter state directly
        const simpleCounterValue = await simpleCounter.getCounter();
        expect(simpleCounterValue).toBe(increaseBy);
    });

    it('should demonstrate both approaches in sequence for learning', async () => {
        console.log("\n=== Learning: Comparing Two Approaches ===");
        
        // Approach 1: Two-Step
        console.log("\n1️⃣ Two-Step Approach:");
        console.log("   - Step 1: Increase counter");
        console.log("   - Step 2: Get value");
        
        const increaseBy1 = 2;
        await caller.sendIncreaseAndGet(deployer.getSender(), {
            increaseBy: increaseBy1,
            value: toNano('0.05'),
        });
        await new Promise(resolve => setTimeout(resolve, 100));
        
        await caller.sendGetCount(deployer.getSender(), {
            value: toNano('0.05'),
        });
        await new Promise(resolve => setTimeout(resolve, 100));
        
        const twoStepValue = await caller.getStoredCounter();
        console.log(`   Result: ${twoStepValue}`);
        
        // Approach 2: Automatic Callback
        console.log("\n2️⃣ Automatic Callback Approach:");
        console.log("   - Single step: Increase + automatic response");
        
        const increaseBy2 = 4;
        await caller.sendIncreaseWithCallback(deployer.getSender(), {
            increaseBy: increaseBy2,
            value: toNano('0.05'),
        });
        await new Promise(resolve => setTimeout(resolve, 100));
        
        const callbackValue = await caller.getStoredCounter();
        console.log(`   Result: ${callbackValue}`);
        
        // Comparison
        console.log("\n📊 Comparison:");
        console.log(`   - Two-Step: ${twoStepValue}`);
        console.log(`   - Callback: ${callbackValue}`);
        console.log(`   - Total: ${twoStepValue + increaseBy2}`);
        
        // Verify final state
        const finalValue = await simpleCounter.getCounter();
        expect(finalValue).toBe(increaseBy1 + increaseBy2);
        console.log(`   - Final SimpleCounter state: ${finalValue}`);
        
        console.log("\n✅ Both approaches were successful!");
    });
});