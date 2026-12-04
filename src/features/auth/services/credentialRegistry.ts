const registry = new Map<string, string>();

const normalize = (email: string): string => email.trim().toLowerCase();

export const registerCredential = (email: string, password: string): void => {
  registry.set(normalize(email), password);
};

export const getRegisteredPassword = (email: string): string | undefined =>
  registry.get(normalize(email));

export const listRegisteredCredentials = (): Record<string, string> =>
  Object.fromEntries(registry.entries());

export const hydrateCredentials = (entries: Record<string, string>): void => {
  for (const [email, password] of Object.entries(entries)) {
    registry.set(normalize(email), password);
  }
};

export const clearRegisteredCredentials = (): void => {
  registry.clear();
};
