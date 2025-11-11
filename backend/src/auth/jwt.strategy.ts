import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UserService } from 'src/user/user.service';
import { PayloadDto } from './dto/auth.dto';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private userService: UserService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: process.env.JWT_SECRET || 'ali123',
    });
  }

  async validate(payload: any): Promise<PayloadDto> {
    const user = await this.userService.findOne(Number(payload.id));

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return {
      id: String(user.id),
      email: user.email,
      username: user.fullName,
      phone: user.phone,
      userType: user.userType,
    };
  }
}
