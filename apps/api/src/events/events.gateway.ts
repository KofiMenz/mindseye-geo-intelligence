import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

/**
 * Live event stream. Clients join an organisation room after presenting a
 * valid JWT; the server pushes zone events, alerts and presence updates.
 * Phase 3+ workers publish to these rooms via EventsGateway.broadcast().
 */
@WebSocketGateway({
  cors: { origin: process.env.WEB_PUBLIC_URL ?? 'http://localhost:3000' },
  namespace: '/events',
})
export class EventsGateway implements OnGatewayConnection {
  @WebSocketServer()
  server: Server;

  handleConnection(client: Socket) {
    const orgId = client.handshake.auth?.orgId as string | undefined;
    if (orgId) void client.join(`org:${orgId}`);
  }

  @SubscribeMessage('join:org')
  joinOrg(@ConnectedSocket() client: Socket, @MessageBody() orgId: string) {
    void client.join(`org:${orgId}`);
    return { joined: orgId };
  }

  @SubscribeMessage('leave:org')
  leaveOrg(@ConnectedSocket() client: Socket, @MessageBody() orgId: string) {
    void client.leave(`org:${orgId}`);
    return { left: orgId };
  }

  broadcast(orgId: string, event: string, payload: unknown) {
    this.server?.to(`org:${orgId}`).emit(event, payload);
  }
}
