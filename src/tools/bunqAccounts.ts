import { z } from "zod";
import { BunqClient } from "../bunq/BunqClient";
import { MONETARY_ACCOUNT_TYPES } from "../bunq/api/AccountAPI";
import type { MonetaryAccount, MonetaryAccountType } from "../bunq/api/AccountAPI";

export default function bunqAccountsTool(bunqClient: BunqClient) {
  const getAccountsByType: Record<MonetaryAccountType, () => Promise<MonetaryAccount[]>> = {
    Bank: () => bunqClient.account.getMonetaryBankAccounts(),
    Joint: () => bunqClient.account.getMonetaryJointAccounts(),
    Savings: () => bunqClient.account.getMonetarySavingsAccounts(),
    External: () => bunqClient.account.getMonetaryExternalAccounts(),
    ExternalSavings: () => bunqClient.account.getMonetaryExternalSavingsAccounts(),
    Card: () => bunqClient.account.getMonetaryCardAccounts(),
  };

  return {
    name: "bunqAccounts",
    description:
      "Get the user's bunq accounts. Returns accounts of every type by default, including joint " +
      "and savings accounts; set 'type' to get only one type. " +
      "Each account has an id, type, status (e.g. ACTIVE or CANCELLED), description (the account's " +
      "name), balance and currency. A missing balance means bunq didn't return one, not that it is zero. " +
      "Use the id as 'monetaryAccountId' in the other tools.",
    parameters: {
      type: z
        .enum(MONETARY_ACCOUNT_TYPES)
        .optional()
        .describe(
          "Only return accounts of this type. Leave out to get all accounts. " +
            "Bank: regular accounts; Joint: shared with another bunq user; Savings: savings accounts; " +
            "External: held at another bank; ExternalSavings: external savings accounts; Card: card accounts.",
        ),
    },
    handler: async ({ type }: { type?: MonetaryAccountType }) => {
      try {
        const accounts = type
          ? await getAccountsByType[type]()
          : await bunqClient.account.getMonetaryAccounts();

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(accounts),
            },
          ],
        };
      } catch (error) {
        console.error(error);
        return {
          content: [{ type: "text", text: `Error fetching accounts: ${error}` }],
          isError: true,
        };
      }
    },
  };
}
