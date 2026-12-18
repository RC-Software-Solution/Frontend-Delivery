import { ErrorUtils } from '../error.utils';

const axios409 = { response: { status: 409, data: { message: 'Cannot change status from completed to delivered', from: 'completed', to: 'delivered' } } };

it('an axios error becomes an ApiError with the status and the server body', () => {
  expect(ErrorUtils.createApiError(axios409)).toMatchObject({ status: 409, message: 'Cannot change status from completed to delivered', details: { from: 'completed' } });
});

it('an ApiError passed through again keeps its status (clients wrap twice: interceptor, then get/put)', () => {
  const once = ErrorUtils.createApiError(axios409);
  const twice = ErrorUtils.createApiError(ErrorUtils.createApiError(once));
  expect(twice).toEqual(once);
});

it('a network failure is status 0 NETWORK_ERROR, also after wrapping again', () => {
  const once = ErrorUtils.createApiError({ request: {} });
  expect(ErrorUtils.createApiError(once)).toMatchObject({ status: 0, code: 'NETWORK_ERROR' });
});

it('a plain Error stays UNKNOWN_ERROR with its message', () => {
  expect(ErrorUtils.createApiError(new Error('boom'))).toMatchObject({ status: 0, code: 'UNKNOWN_ERROR', message: 'boom' });
});
