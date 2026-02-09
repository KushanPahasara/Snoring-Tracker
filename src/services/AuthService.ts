import AsyncStorage from '@react-native-async-storage/async-storage';

const USERS_KEY = 'snoring_tracker_users';
const CURRENT_USER_KEY = 'snoring_tracker_current_user';

export interface User {
    id: string;
    name: string;
    email: string;
    password?: string; // In a real app, never store plain text passwords!
}

class AuthService {
    // Simulate network delay
    private async delay(ms: number) {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }

    async register(name: string, email: string, password: string): Promise<User> {
        await this.delay(1000);

        const usersJson = await AsyncStorage.getItem(USERS_KEY);
        const users: User[] = usersJson ? JSON.parse(usersJson) : [];

        const existingUser = users.find((u) => u.email === email);
        if (existingUser) {
            throw new Error('User with this email already exists');
        }

        const newUser: User = {
            id: Math.random().toString(36).substr(2, 9),
            name,
            email,
            password, // Mock: Storing password for login check
        };

        users.push(newUser);
        await AsyncStorage.setItem(USERS_KEY, JSON.stringify(users));

        // Auto login after register
        const { password: _, ...userWithoutPassword } = newUser;
        await AsyncStorage.setItem(CURRENT_USER_KEY, JSON.stringify(userWithoutPassword));

        return userWithoutPassword;
    }

    async login(email: string, password: string): Promise<User> {
        await this.delay(1000);

        const usersJson = await AsyncStorage.getItem(USERS_KEY);
        const users: User[] = usersJson ? JSON.parse(usersJson) : [];

        const user = users.find((u) => u.email === email && u.password === password);

        if (!user) {
            throw new Error('Invalid email or password');
        }

        const { password: _, ...userWithoutPassword } = user;
        await AsyncStorage.setItem(CURRENT_USER_KEY, JSON.stringify(userWithoutPassword));

        return userWithoutPassword;
    }

    async logout(): Promise<void> {
        await AsyncStorage.removeItem(CURRENT_USER_KEY);
    }

    async getCurrentUser(): Promise<User | null> {
        const userJson = await AsyncStorage.getItem(CURRENT_USER_KEY);
        return userJson ? JSON.parse(userJson) : null;
    }
}

export default new AuthService();
