const { seedAdmin } = require('../../src/db/seed');

describe('seedAdmin', () => {
  it('creates an admin user when one does not already exist', async () => {
    const mockRepo = {
      findByEmail: jest.fn().mockResolvedValue(null),
      createUser: jest.fn().mockResolvedValue({
        id: 1,
        name: 'System Admin',
        email: 'admin@eventhub.local',
        role: 'admin',
      }),
    };

    const result = await seedAdmin({
      userRepository: mockRepo,
      name: 'System Admin',
      email: 'ADMIN@EventHub.local',
      password: 'AdminPassword123',
    });

    expect(mockRepo.findByEmail).toHaveBeenCalledWith('admin@eventhub.local');
    expect(mockRepo.createUser).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'System Admin',
        email: 'admin@eventhub.local',
        role: 'admin',
      })
    );
    expect(result.created).toBe(true);
  });

  it('skips creation if admin email already exists', async () => {
    const mockRepo = {
      findByEmail: jest.fn().mockResolvedValue({
        id: 1,
        email: 'admin@eventhub.local',
        role: 'admin',
      }),
      createUser: jest.fn(),
    };

    const result = await seedAdmin({
      userRepository: mockRepo,
      name: 'System Admin',
      email: 'admin@eventhub.local',
      password: 'AdminPassword123',
    });

    expect(mockRepo.createUser).not.toHaveBeenCalled();
    expect(result.created).toBe(false);
  });
});
