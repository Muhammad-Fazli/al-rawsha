<?php

namespace App\Console\Commands;

use App\Enums\PanelRole;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

use function Laravel\Prompts\password;

/**
 * Gives a person access to the admin panel (D-42), or takes it away with --revoke.
 * The password is typed at a hidden prompt, never passed as an argument.
 */
class PanelUser extends Command
{
    protected $signature = 'panel:user
        {email : Sign-in email for the panel}
        {--role=admin : One of: admin, native}
        {--name= : Display name (required for a new user)}
        {--revoke : Remove panel access; the account itself stays}';

    protected $description = 'Create or update an admin-panel user (admin or native), or revoke panel access';

    public function handle(): int
    {
        $email = mb_strtolower(trim($this->argument('email')));
        $user = User::where('email', $email)->first();

        if ($this->option('revoke')) {
            return $this->revoke($user, $email);
        }

        $input = ['email' => $email, 'role' => $this->option('role'), 'name' => $this->option('name')];
        $validator = Validator::make($input, [
            'email' => ['required', 'email'],
            'role' => ['required', Rule::enum(PanelRole::class)],
            'name' => [$user ? 'nullable' : 'required', 'string', 'max:100'],
        ]);
        if ($validator->fails()) {
            foreach ($validator->errors()->all() as $error) {
                $this->error($error);
            }

            return self::FAILURE;
        }

        $user ??= new User(['email' => $email]);
        if ($input['name']) {
            $user->name = $input['name'];
        }
        if (! $user->exists || $this->confirm('Set a new password?', false)) {
            $user->password = $this->askPassword();
        }
        $user->panel_role = PanelRole::from($input['role']);
        $user->save();

        $this->info("{$email} can now sign in to /".config('admin.path')." as {$user->panel_role->value}.");

        return self::SUCCESS;
    }

    private function revoke(?User $user, string $email): int
    {
        if (! $user?->panel_role) {
            $this->warn("{$email} has no panel access.");

            return self::SUCCESS;
        }
        $user->panel_role = null;
        $user->save();
        $this->info("Panel access removed for {$email}.");

        return self::SUCCESS;
    }

    private function askPassword(): string
    {
        return password(
            label: 'Password',
            required: true,
            validate: fn (string $value) => Validator::make(
                ['password' => $value],
                ['password' => [Password::min(10)->letters()->numbers()]],
            )->errors()->first('password') ?: null,
        );
    }
}
