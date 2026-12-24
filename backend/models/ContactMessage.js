import { createPgModel } from '../db/pgModel.js';

const ContactMessage = createPgModel({
    modelName: 'ContactMessage',
    tableName: 'contact_messages',
    fieldMap: {
        name: 'name',
        email: 'email',
        phone: 'phone',
        subject: 'subject',
        message: 'message',
        status: 'status',
        emailDispatched: 'email_dispatched',
        createdAt: 'created_at',
        updatedAt: 'updated_at',
    },
    defaults: {
        phone: '',
        status: 'new',
        emailDispatched: false,
    },
});

export default ContactMessage;
