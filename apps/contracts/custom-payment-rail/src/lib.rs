#![no_std]
use soroban_sdk::{contract, contractimpl, Address, Env, token};

#[contract]
pub struct CustomPaymentRail;
#[contractimpl]
impl CustomPaymentRail {
    pub fn pay_with_rules(
        env: Env, 
        sender: Address, 
        recipient: Address, 
        usdc_token: Address,
        treasury: Address,
        amount: i128
    ) {
        // 1. Enforce Authentication (Ensures caller owns the sender wallet)
        sender.require_auth();

        // 2. Custom Business Rule: Max limit check ($1,000 max per transaction)
        let max_limit: i128 = 1_000_0000000; // USDC has 7 decimals on Stellar
        if amount > max_limit {
            panic!("Transaction exceeds maximum allowed limit!");
        }

        // 3. Fee Logic: 0.5% Protocol Fee
        let fee = amount * 5 / 1000;
        let net_amount = amount - fee;

        let client = token::Client::new(&env, &usdc_token);

        // 4. Execute Transfers
        // Transfer fee to Treasury
        //let treasury_addr_str = soroban_sdk::String::from_str(&env, "G_TREASURY_ADDRESS...");
        //let treasury: Address = Address::from_string(&treasury_addr_str);
        client.transfer(&sender, &treasury, &fee);

        // Transfer remaining balance to Recipient/Anchor
        client.transfer(&sender, &recipient, &net_amount);
    }
}