import { Controller, forwardRef, Inject } from '@nestjs/common';
import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { NotificationService } from './notification.service';
import { createClient } from 'redis';
import { createAdapter } from '@socket.io/redis-adapter';

@Controller('webConnetion')
// The orgigin is fetched from environment variables to allow dynamic configuration
@WebSocketGateway({ cors: {  origin: process.env.ALLOWED_ORIGINS
      ? process.env.ALLOWED_ORIGINS.split(',').map(o => o.trim())
      : [],
  }, path: '/ws-notifications' })
export class NotificationGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  constructor(
    @Inject(forwardRef(() => NotificationService))
    private readonly notificationService: NotificationService,
  ) {}
  @WebSocketServer()
  server: Server;
  private connectedUsers = new Map<string, string>();

 async afterInit() {
    const redisHost = process.env.REDIS_HOST;
    const redisPort = process.env.REDIS_PORT
    const redisUrl = `redis://${redisHost}:${redisPort}`;

    // Create Redis clients for pub/sub
    const pubClient = createClient({ url: redisUrl });
    const subClient = pubClient.duplicate();
 
    await pubClient.connect();
    await subClient.connect();
 
    this.server.adapter(createAdapter(pubClient, subClient));
  }
  // Handle new connection
  handleConnection(client: Socket) {
    const userId = client.handshake.query.userId as string;
    if (!userId) {
      client.disconnect();
      return;
    }
    // this.connectedUsers.set(userId, client.id);
    client.join(userId); // Join a room named by the userId
  }
  // Handle disconnection
  handleDisconnect(client: Socket) {
    const userId = Array.from(this.connectedUsers.entries()).find(
      ([, socketId]) => socketId === client.id,
    )?.[0];
    if (userId) {
      this.connectedUsers.delete(userId);
    }
  }

  // Send notifications using WebSocket
  async sendNotificationToUser(userId: string, notification: any) {
    this.server.to(userId).emit('notification', notification);
  }

  // Listen for messages from the client
  @SubscribeMessage('sendNotification')
  async handleNotification(
    @MessageBody() data: any,
    @ConnectedSocket() client: Socket,
  ) {
    const { userId, notification } = data;
    await this.sendNotificationToUser(userId, notification);
  }

  // Send notifications using WebSocket
  async sendAllNotificationToUser(userId: string) {
    // TODO: Replace with actual DB call
    const notifications = await this.getNotificationsFromDB(userId);
    this.server.to(userId).emit('notifications', notifications);
  }

  @SubscribeMessage('getNotifications')
  async handleGetNotifications(
    @MessageBody() userId: string,
    @ConnectedSocket() client: Socket,
  ) {
    // TODO: Replace with actual DB call
    const notifications = await this.getNotificationsFromDB(userId);

    client.emit('notifications', notifications);
  }

  // Dummy DB query method – replace with real DB logic
  private async getNotificationsFromDB(userId: string) {
    return await this.notificationService.getUnreadNotification(userId);
  }
}
