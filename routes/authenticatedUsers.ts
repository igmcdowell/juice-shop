/*
 * Copyright (c) 2014-2026 Bjoern Kimminich & the OWASP Juice Shop contributors.
 * SPDX-License-Identifier: MIT
 */
import { type Request, type Response, type NextFunction } from 'express'
import { UserModel } from '../models/user'
import { decode, verify } from 'jsonwebtoken'
import * as security from '../lib/insecurity'
import * as utils from '../lib/utils'

async function retrieveUserList (req: Request, res: Response, next: NextFunction) {
  try {
    const decodedToken = verify(utils.jwtFrom(req), security.publicKey) && decode(utils.jwtFrom(req))
    const userRole = decodedToken?.data?.role

    if (userRole !== 'admin' && userRole !== 'accounting') {
      res.status(403).json({
        status: 'error',
        error: 'Malicious activity detected'
      })
      return
    }

    const users = await UserModel.findAll()

    res.json({
      status: 'success',
      data: users.map((user) => {
        const userToken = security.authenticatedUsers.tokenOf(user)
        let lastLoginTime: number | null = null
        if (userToken) {
          const parsedToken = decode(userToken, { json: true })
          lastLoginTime = parsedToken ? Math.floor(new Date(parsedToken?.iat ?? 0 * 1000).getTime()) : null
        }

        return {
          ...user.dataValues,
          password: user.password?.replace(/./g, '*'),
          totpSecret: user.totpSecret?.replace(/./g, '*'),
          lastLoginTime
        }
      })
    })
  } catch (error) {
    next(error)
  }
}

export default () => retrieveUserList
