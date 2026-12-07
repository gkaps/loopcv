import swaggerJsdoc from 'swagger-jsdoc';
import dotenv from 'dotenv';

dotenv.config()

const options = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'User job application API',
            version: '1.0.0',
            description: 'An API that allows users to simulate job applications',
        },
        servers: [
            {
                url: `http://localhost:${process.env.PORT || 3000}`,
            },
        ],
    },
    apis: ['**/app.{ts,js}', '**/index.js' ], // Routes to controllers
};

const specs = swaggerJsdoc(options);

export default specs;