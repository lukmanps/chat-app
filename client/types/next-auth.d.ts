import 'next-auth';
import { AuthUser } from './index';

declare module 'next-auth' {
    interface Session {
        accessToken?: string;
        user?: AuthUser;
    }

    interface User {
        accessToken?: string;
        user?: AuthUser;
    }
}

declare module 'next-auth/jwt' {
    interface JWT {
        accessToken?: string;
        user?: AuthUser;
    }
}
