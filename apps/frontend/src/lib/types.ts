export interface User {
	id: number;
	username: string;
	email: string;
}

export interface Room {
	id: number;
	name: string;
	capacity: number;
	equipment: string[];
}

export interface Booking {
	id: number;
	roomId: number;
	roomName: string;
	startTime: string;
	endTime: string;
	status: 'confirmed' | 'cancelled';
	createdAt: string;
}
