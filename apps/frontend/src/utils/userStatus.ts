// userStatus.ts
export let isUserConnected: boolean = false;

export const setUserStatus = (status: boolean) => {
  isUserConnected = status;
};
