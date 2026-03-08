class LoggerService {
  info(context: string, message: string) {
    console.log(`[${context}] ${message}`);
  }
  
  error(context: string, message: string, error?: unknown) {
    console.error(`[${context}] ${message}`, error);
  }
  
  warn(context: string, message: string) {
    console.warn(`[${context}] ${message}`);
  }
}

export const loggerService = new LoggerService();
