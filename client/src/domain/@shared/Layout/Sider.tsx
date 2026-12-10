import { Button, Menu as AntdMenu, type MenuProps, theme } from 'antd';
import AntdSider from 'antd/es/layout/Sider';

import { LeftOutlined, RightOutlined } from '@ant-design/icons';

import type { RenderSiderProps } from './Root';

type SiderProps = RenderSiderProps & Pick<MenuProps, 'items' | 'defaultSelectedKeys'>;

export function Sider({ collapsed, onCollapse, items, defaultSelectedKeys }: SiderProps) {
    const { token } = theme.useToken();

    return (
        <AntdSider
            width={200}
            breakpoint="md"
            collapsible
            collapsed={collapsed}
            onCollapse={onCollapse}
            trigger={(
                <Button
                    type="text"
                    icon={collapsed ? <RightOutlined /> : <LeftOutlined />}
                    aria-label={collapsed ? 'Expandir menu' : 'Recolher menu'}
                    aria-expanded={!collapsed}
                    aria-controls="main-menu"
                    block
                    style={{ height: '100%', color: 'inherit' }}
                />
            )}
            style={{ background: token.colorBgContainer }}
        >
            <AntdMenu
                id="main-menu"
                mode="inline"
                theme="dark"
                items={items}
                defaultSelectedKeys={defaultSelectedKeys}
                style={{ height: '100%', borderRight: 0 }}
            />
        </AntdSider>
    );
}
