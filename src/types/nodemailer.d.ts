declare module "nodemailer" {
  type MailOptions = {
    from?: string;
    to: string;
    subject: string;
    text: string;
    html?: string;
  };

  type Transporter = {
    sendMail(options: MailOptions): Promise<unknown>;
  };

  const nodemailer: {
    createTransport(options: Record<string, unknown>): Transporter;
  };

  export default nodemailer;
}
