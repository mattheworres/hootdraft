<?php

namespace HootDraft\Tests\Unit\Domain;

use HootDraft\Domain\Services\DatabaseCacheService;
use PHPUnit\Framework\TestCase;
use Symfony\Component\Filesystem\Filesystem;

class DatabaseCacheServiceTest extends TestCase
{
  private string $path;

  protected function setUp(): void
  {
    $this->path = sys_get_temp_dir() . '/hootdraft-cache-test-' . bin2hex(random_bytes(4));
  }

  protected function tearDown(): void
  {
    (new Filesystem())->remove($this->path);
  }

  public function testOnlyThePhpUserCanReachTheCachedFiles(): void
  {
    $cache = new DatabaseCacheService($this->path, 60);
    $cache->SetCachedItem('draft1', (object) ['draft_password' => 'secret']);

    // The files themselves follow the umask, so the folders above them are what keep other users out
    clearstatcache();
    $folders = [$this->path];
    foreach (new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator($this->path, \FilesystemIterator::SKIP_DOTS), \RecursiveIteratorIterator::SELF_FIRST) as $entry) {
      if ($entry->isDir()) {
        $folders[] = $entry->getPathname();
      }
    }

    $this->assertGreaterThan(1, count($folders));
    foreach ($folders as $folder) {
      $this->assertSame('0700', substr(sprintf('%o', fileperms($folder)), -4), $folder);
    }
  }
}
