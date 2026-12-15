<?php

namespace HootDraft\Http;

/** The rate limit a route names in its `_rate_limit` default. Each has a limiter of its own in framework.yaml. */
enum RateLimit: string
{
  case Account = 'account';
  case Invite = 'invite';
  case DepthChart = 'depth_chart';
}
