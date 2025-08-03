import { Address, beginCell, Cell, Contract, contractAddress, ContractProvider, Sender, SendMode } from '@ton/core';

export type CallerConfig = {
    id: number;
    counterValue: number;
    simpleCounterAddress: Address;
};

export function callerConfigToCell(config: CallerConfig): Cell {
    return beginCell()
        .storeUint(config.id, 32)
        .storeUint(config.counterValue, 32)
        .storeAddress(config.simpleCounterAddress)
        .endCell();
}

export const Opcodes = {
    increase: 0x7e8764ef,
    getCount: 0xb1a476a3,
    increaseWithCallback: 0xc0d8f19b
};

export class Caller implements Contract {
    constructor(readonly address: Address, readonly init?: { code: Cell; data: Cell }) {}

    static createFromAddress(address: Address) {
        return new Caller(address);
    }

    static createFromConfig(config: CallerConfig, code: Cell, workchain = 0) {
        const data = callerConfigToCell(config);
        const init = { code, data };
        return new Caller(contractAddress(workchain, init), init);
    }

    async sendDeploy(provider: ContractProvider, via: Sender, value: bigint) {
        await provider.internal(via, {
            value,
            sendMode: SendMode.PAY_GAS_SEPARATELY,
            body: beginCell().endCell(),
        });
    }

    async sendIncreaseAndGet(
        provider: ContractProvider,
        via: Sender,
        opts: {
            increaseBy: number;
            value: bigint;
            queryID?: number;
        }
    ) {
        await provider.internal(via, {
            value: opts.value,
            sendMode: SendMode.PAY_GAS_SEPARATELY,
            body: beginCell()
                .storeUint(Opcodes.increase, 32)
                .storeUint(opts.queryID ?? 0, 64)
                .storeUint(opts.increaseBy, 32)
                .endCell(),
        });
    }

    async sendIncreaseWithCallback(
        provider: ContractProvider,
        via: Sender,
        opts: {
            increaseBy: number;
            value: bigint;
            queryID?: number;
        }
    ) {
        await provider.internal(via, {
            value: opts.value,
            sendMode: SendMode.PAY_GAS_SEPARATELY,
            body: beginCell()
                .storeUint(Opcodes.increaseWithCallback, 32)
                .storeUint(opts.queryID ?? 0, 64)
                .storeUint(opts.increaseBy, 32)
                .endCell(),
        });
    }

    async sendGetCount(
        provider: ContractProvider,
        via: Sender,
        opts: {
            value: bigint;
            queryID?: number;
        }
    ) {
        await provider.internal(via, {
            value: opts.value,
            sendMode: SendMode.PAY_GAS_SEPARATELY,
            body: beginCell()
                .storeUint(Opcodes.getCount, 32)
                .storeUint(opts.queryID ?? 0, 64)
                .endCell(),
        });
    }

    async getStoredCounter(provider: ContractProvider) {
        const result = await provider.get('get_stored_counter', []);
        return result.stack.readNumber();
    }
}