import crypto from 'crypto';
import axios from 'axios';
import { PrismaClient, Plan, TxStatus, PaymentEnv } from '@prisma/client';
import { PLAN_CONFIG } from './auth';

const prisma = new PrismaClient();

// Environment-specific configurations
const DIRECTPAY_CONFIGS = {
  SANDBOX: {
    baseUrl: 'https://sandbox.directpayph.com/api',
    username: process.env.SANDBOX_NEXUSPAY_USERNAME || 'test_flsz2hnw',
    password: process.env.SANDBOX_NEXUSPAY_PASSWORD || 'P8oGxu9k3zkxdrgQ',
    merchantId: process.env.SANDBOX_NEXUSPAY_MERCHANT_ID || 'TEST5VMFBNLCWJKD',
    merchantKey: process.env.SANDBOX_NEXUSPAY_KEY || 'KEYYS4A4OWZL4SV5',
  },
  PRODUCTION: {
    baseUrl: process.env.NEXUSPAY_BASE_URL || 'https://nexuspay.cloud/api',
    username: process.env.NEXUSPAY_USERNAME || '',
    password: process.env.NEXUSPAY_PASSWORD || '',
    merchantId: process.env.NEXUSPAY_MERCHANT_ID || '',
    merchantKey: process.env.NEXUSPAY_KEY || '',
  },
};

interface DirectPayConfig {
  baseUrl: string;
  username: string;
  password: string;
  merchantId: string;
  merchantKey: string;
  webhookSecret: string;
  appUrl: string;
}

class DirectPayService {
  private token: string | null = null;
  private tokenExpiry: number = 0;
  private sessionCookie: string = '';
  private currentEnv: PaymentEnv = 'SANDBOX';

  constructor() {
    // Initialize with sandbox by default for safety
    this.currentEnv = 'SANDBOX';
  }

  // Get current environment from database
  async getPaymentEnvironment(): Promise<PaymentEnv> {
    try {
      const settings = await prisma.systemSettings.findUnique({
        where: { id: 'default' },
      });
      return settings?.paymentEnv || 'SANDBOX';
    } catch {
      return 'SANDBOX';
    }
  }

  // Set payment environment
  async setPaymentEnvironment(env: PaymentEnv, updatedBy?: string): Promise<void> {
    await prisma.systemSettings.upsert({
      where: { id: 'default' },
      update: { paymentEnv: env, updatedBy },
      create: { id: 'default', paymentEnv: env, updatedBy },
    });

    // Clear cached token when environment changes
    this.token = null;
    this.tokenExpiry = 0;
    this.currentEnv = env;
  }

  // Get active configuration
  private async getConfig(): Promise<DirectPayConfig> {
    const env = await this.getPaymentEnvironment();
    const envConfig = DIRECTPAY_CONFIGS[env];
    this.currentEnv = env;

    return {
      ...envConfig,
      webhookSecret: process.env.NEXUSPAY_WEBHOOK_SECRET || '',
      appUrl: process.env.APP_URL || 'https://voice.innovatehub.site',
    };
  }

  private async getToken(): Promise<string> {
    // Check if environment changed
    const currentEnv = await this.getPaymentEnvironment();
    if (currentEnv !== this.currentEnv) {
      this.token = null;
      this.tokenExpiry = 0;
      this.currentEnv = currentEnv;
    }

    if (this.token && Date.now() < this.tokenExpiry) {
      return this.token;
    }

    const config = await this.getConfig();

    try {
      // Step 1: Get CSRF token
      const csrfResponse = await axios.get(`${config.baseUrl}/csrf_token`, {
        withCredentials: true,
        timeout: 10000,
      });
      
      const csrfToken = csrfResponse.data.csrf_token;
      const cookies = csrfResponse.headers['set-cookie'];
      
      if (cookies) {
        const sessionMatch = cookies.join(';').match(/PHPSESSID=([^;]+)/);
        if (sessionMatch) {
          this.sessionCookie = `PHPSESSID=${sessionMatch[1]}`;
        }
      }

      // Step 2: Login
      const loginResponse = await axios.post(
        `${config.baseUrl}/create/login`,
        {
          username: config.username,
          password: config.password,
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'X-CSRF-TOKEN': csrfToken,
            'Cookie': this.sessionCookie,
          },
          timeout: 10000,
        }
      );

      if (loginResponse.data.status !== 'success') {
        throw new Error(loginResponse.data.message || 'DirectPay login failed');
      }

      this.token = loginResponse.data.data.token;
      this.tokenExpiry = Date.now() + 25 * 60 * 1000; // 25 minutes

      return this.token!;
    } catch (error: any) {
      console.error('DirectPay auth error:', error.message);
      throw new Error(`Payment gateway authentication failed (${this.currentEnv})`);
    }
  }

  async createSubscriptionPayment(userId: string, plan: Plan) {
    const planConfig = PLAN_CONFIG[plan];
    if (!planConfig || planConfig.price === 0) {
      throw new Error('Invalid plan or free plan selected');
    }

    const config = await this.getConfig();
    const token = await this.getToken();
    const reference = `IV-${userId.substring(0, 8)}-${Date.now()}`;
    const env = await this.getPaymentEnvironment();

    try {
      const response = await axios.post(
        `${config.baseUrl}/pay_cashin`,
        {
          amount: planConfig.price,
          webhook: `${config.appUrl}/api/payments/webhook`,
          redirectUrl: `${config.appUrl}/dashboard?payment=success`,
          merchantpaymentreferences: reference,
        },
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          timeout: 15000,
        }
      );

      const data = response.data;

      if (data.status !== 'success' && !data.link) {
        throw new Error(data.message || 'Failed to create payment');
      }

      // Create transaction record with environment info
      const transaction = await prisma.transaction.create({
        data: {
          userId,
          type: 'SUBSCRIPTION',
          plan,
          amount: planConfig.price,
          status: 'PENDING',
          directpayRef: data.transactionId,
          directpayLink: data.link,
          metadata: {
            qrphraw: data.qrphraw,
            reference,
            environment: env,
          },
        },
      });

      return {
        transactionId: transaction.id,
        paymentUrl: data.link,
        directpayRef: data.transactionId,
        amount: planConfig.price,
        plan: planConfig.name,
        environment: env,
        isSandbox: env === 'SANDBOX',
      };
    } catch (error: any) {
      console.error('DirectPay payment error:', error.response?.data || error.message);
      throw new Error(`Failed to create payment (${env})`);
    }
  }

  async checkPaymentStatus(directpayRef: string) {
    const config = await this.getConfig();
    const token = await this.getToken();

    try {
      const response = await axios.get(
        `${config.baseUrl}/cashin_transactions_status/${directpayRef}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
          timeout: 10000,
        }
      );

      return {
        status: response.data.transaction_status,
        amount: response.data.total_amount,
        reference: response.data.reference_number,
      };
    } catch (error: any) {
      console.error('DirectPay status check error:', error.message);
      throw new Error('Failed to check payment status');
    }
  }

  async processWebhook(payload: any) {
    console.log('DirectPay webhook received:', JSON.stringify(payload));

    const { 
      transactionId, 
      transaction_id,
      transaction_status, 
      status,
      total_amount,
      amount,
      merchantpaymentreferences,
    } = payload;

    const txRef = transactionId || transaction_id;
    const txStatus = transaction_status || status;
    const txAmount = total_amount || amount;

    if (!txRef) {
      console.error('Webhook missing transaction ID');
      return { success: false, error: 'Missing transaction ID' };
    }

    // Find the transaction
    const transaction = await prisma.transaction.findUnique({
      where: { directpayRef: txRef },
      include: { user: true },
    });

    if (!transaction) {
      console.error('Transaction not found:', txRef);
      return { success: false, error: 'Transaction not found' };
    }

    // Already processed
    if (transaction.status === 'SUCCESS') {
      console.log('Transaction already processed:', txRef);
      return { success: true, message: 'Already processed' };
    }

    const isSuccess = txStatus?.toUpperCase() === 'SUCCESS' || status === 'success';

    if (isSuccess) {
      // Update transaction status
      await prisma.transaction.update({
        where: { id: transaction.id },
        data: { status: 'SUCCESS' },
      });

      // Activate/upgrade subscription
      if (transaction.plan) {
        const planConfig = PLAN_CONFIG[transaction.plan];
        const periodEnd = new Date();
        periodEnd.setMonth(periodEnd.getMonth() + 1);

        await prisma.subscription.upsert({
          where: { userId: transaction.userId },
          update: {
            plan: transaction.plan,
            status: 'ACTIVE',
            charsLimit: planConfig.charsLimit,
            charsUsed: 0, // Reset on new subscription
            periodStart: new Date(),
            periodEnd,
          },
          create: {
            userId: transaction.userId,
            plan: transaction.plan,
            status: 'ACTIVE',
            charsLimit: planConfig.charsLimit,
            periodEnd,
          },
        });

        console.log(`Subscription activated: ${transaction.userId} -> ${transaction.plan}`);
      }

      return { success: true, message: 'Payment processed' };
    } else {
      // Payment failed
      await prisma.transaction.update({
        where: { id: transaction.id },
        data: { status: 'FAILED' },
      });

      return { success: true, message: 'Payment failed status recorded' };
    }
  }

  async getBalance(): Promise<number> {
    const config = await this.getConfig();
    const token = await this.getToken();

    try {
      const response = await axios.get(`${config.baseUrl}/user/info`, {
        headers: { 'Authorization': `Bearer ${token}` },
        timeout: 10000,
      });

      return parseFloat(response.data.data?.wallet_funds || '0');
    } catch (error) {
      console.error('DirectPay balance error:', error);
      return 0;
    }
  }

  // Simulate successful payment (sandbox only)
  async simulatePayment(transactionId: string): Promise<boolean> {
    const env = await this.getPaymentEnvironment();
    if (env !== 'SANDBOX') {
      throw new Error('Payment simulation only available in sandbox mode');
    }

    const transaction = await prisma.transaction.findUnique({
      where: { id: transactionId },
    });

    if (!transaction) {
      throw new Error('Transaction not found');
    }

    // Simulate webhook callback
    await this.processWebhook({
      transactionId: transaction.directpayRef,
      transaction_status: 'SUCCESS',
      total_amount: transaction.amount,
    });

    return true;
  }

  // Get environment info for display
  async getEnvironmentInfo() {
    const env = await this.getPaymentEnvironment();
    return {
      environment: env,
      isSandbox: env === 'SANDBOX',
      baseUrl: DIRECTPAY_CONFIGS[env].baseUrl,
      description: env === 'SANDBOX' 
        ? 'Test mode - No real payments will be processed'
        : 'Live mode - Real payments are being processed',
    };
  }
}

export const directPayService = new DirectPayService();
