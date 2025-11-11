import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UserService } from 'src/user/user.service';
import { AuthDto, PayloadDto } from './dto/auth.dto';
import { CreateUserDto } from 'src/user/dto/user.dto';

@Injectable()
export class AuthService {
  constructor(
    private userService: UserService,
    private jwtService: JwtService,
  ) {}

  async signUp(dto: CreateUserDto) {
    const user = await this.userService.create(dto);

    const payload: PayloadDto = {
      id: String(user.id),
      email: user.email,
      username: user.fullName,
      phone: user.phone ?? null,
      userType: user.userType,
    };

    return {
      status: true,
      message: 'User created successfully',
      user,
      token: this.jwtService.sign(payload),
    };
  }

  async signIn(dto: AuthDto) {
    const user = await this.userService.findByEmailWithPassword(dto.email);

    if (!user || !(await bcrypt.compare(dto.password, user.password))) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload: PayloadDto = {
      id: String(user.id),
      email: user.email,
      username: user.fullName,
      phone: user.phone ?? null,
      userType: user.userType,
    };

    const { password, ...userWithoutPassword } = user;

    return {
      token: this.jwtService.sign(payload),
      user: userWithoutPassword,
    };
  }
}
