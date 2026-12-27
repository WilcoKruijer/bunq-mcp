import { BunqContext } from "../BunqContext";

/**
 * Account types that have their own `getMonetary<X>Accounts` method.
 *
 * bunq can also return Light, Investment and SwitchService accounts. Those are only included in
 * `getMonetaryAccounts`.
 */
export const MONETARY_ACCOUNT_TYPES = [
  "Bank",
  "Joint",
  "Savings",
  "External",
  "ExternalSavings",
  "Card",
] as const;

export type MonetaryAccountType = (typeof MONETARY_ACCOUNT_TYPES)[number];

export interface MonetaryAccount {
  id: number;
  /** bunq's object name without the "MonetaryAccount" prefix, e.g. "Bank" or "Joint". */
  type: string;
  /** For example ACTIVE, BLOCKED, CANCELLED or PENDING_REOPEN. */
  status?: string;
  description: string;
  /** Decimal amount as a string. Missing if bunq doesn't return a balance. */
  balance?: string;
  currency?: string;
}

export class AccountAPI {
  #context: BunqContext;

  constructor(context: BunqContext) {
    this.#context = context;
  }

  /**
   * Get the user's monetary accounts of every type (max 200, bunq's page limit).
   *
   * Use one of the `getMonetary<X>Accounts` methods to get a single type.
   */
  async getMonetaryAccounts(
    userId: number = this.#context.token.userId,
  ): Promise<MonetaryAccount[]> {
    // Each item is wrapped in a key naming its type, e.g. { MonetaryAccountJoint: { ... } }.
    type AccountResponse = {
      Response: Array<
        Record<
          string,
          {
            id: number;
            description: string;
            status?: string;
            currency?: string;
            balance?: {
              value: string;
              currency: string;
            } | null;
          }
        >
      >;
    };

    const data = await this.#context.makeSignedRequest<AccountResponse>(
      `/user/${userId}/monetary-account?count=200`,
    );

    return data.Response.flatMap((item) =>
      Object.entries(item).map(([key, account]) => ({
        id: account.id,
        type: key.replace(/^MonetaryAccount/, ""),
        status: account.status,
        description: account.description,
        balance: account.balance?.value,
        currency: account.balance?.currency ?? account.currency,
      })),
    );
  }

  /** Get only regular bank accounts. Excludes joint and savings accounts. */
  async getMonetaryBankAccounts(userId?: number) {
    return this.#getMonetaryAccountsOfType("Bank", userId);
  }

  /** Get only joint accounts, which are shared with another bunq user. */
  async getMonetaryJointAccounts(userId?: number) {
    return this.#getMonetaryAccountsOfType("Joint", userId);
  }

  /** Get only savings accounts. */
  async getMonetarySavingsAccounts(userId?: number) {
    return this.#getMonetaryAccountsOfType("Savings", userId);
  }

  /** Get only external accounts, which are held at another bank. */
  async getMonetaryExternalAccounts(userId?: number) {
    return this.#getMonetaryAccountsOfType("External", userId);
  }

  /** Get only external savings accounts. */
  async getMonetaryExternalSavingsAccounts(userId?: number) {
    return this.#getMonetaryAccountsOfType("ExternalSavings", userId);
  }

  /** Get only card accounts. */
  async getMonetaryCardAccounts(userId?: number) {
    return this.#getMonetaryAccountsOfType("Card", userId);
  }

  async #getMonetaryAccountsOfType(type: MonetaryAccountType, userId?: number) {
    const accounts = await this.getMonetaryAccounts(userId);
    return accounts.filter((account) => account.type === type);
  }

  /**
   * Get payment auto-allocate objects for a specific monetary account (focused fields only)
   */
  async getPaymentAutoAllocates({
    userId = this.#context.token.userId,
    monetaryAccountId,
  }: {
    userId?: number;
    monetaryAccountId: number;
  }) {
    type PaymentAutoAllocateResponse = {
      Response: Array<{
        PaymentAutoAllocate: {
          id: number;
          created: string;
          updated: string;
          type: string;
          status: string;
          trigger_amount: { value: string; currency: string };
          payment: any;
        };
      }>;
    };
    const url = `/user/${userId}/monetary-account/${monetaryAccountId}/payment-auto-allocate`;
    const data = await this.#context.makeSignedRequest<PaymentAutoAllocateResponse>(url);
    // Only return the focused fields
    return data.Response.map((item) => ({
      id: item.PaymentAutoAllocate.id,
      created: item.PaymentAutoAllocate.created,
      updated: item.PaymentAutoAllocate.updated,
      type: item.PaymentAutoAllocate.type,
      status: item.PaymentAutoAllocate.status,
      trigger_amount: item.PaymentAutoAllocate.trigger_amount,
      payment: item.PaymentAutoAllocate.payment,
    }));
  }
}
